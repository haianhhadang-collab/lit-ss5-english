// Journey of the Dreams · audio.js
// Nhạc nền và hiệu ứng: tệp thật trong www/am-thanh (3/12), thiếu tệp thì tổng hợp bằng Web Audio; giọng đọc tiếng Anh:
// voice/<slug>.mp3 → AndroidTTS (vỏ APK) → speechSynthesis en-US. Theo khuôn audio.js của Letterhold.
// API: CTP.audio.mo() · nhac(chuDe) · sfx(ten) · doc(text) · docVi(text) · dat({nhac, hieu_ung, giong}) · dung() · tiep()
//      · dangKy({chu_de, sfx, thay, theo_so}) · chuDe(data, macDinh) · coSfx(ten) · sfxHoac(ten, duPhong)
// Season 2: tệp riêng (game2/www/js/nhac-s2.js, nạp sau audio.js) gọi dangKy để thêm chủ đề nhạc, hiệu ứng tổng hợp.
// Season 1 không nạp tệp đó nên giữ nguyên bộ nhạc, hiệu ứng cũ.
"use strict";
(function () {
  var A = CTP.audio = {};
  var ctx = null, master = null, busNhac = null, busSfx = null, nhieu = null;
  var vol = { nhac: 0.5, hieu_ung: 0.8, giong: 1.0 };
  var tamDung = false;

  function AC() { return window.AudioContext || window.webkitAudioContext || null; }
  function mo() {
    if (ctx) { if (ctx.state === "suspended" && !tamDung) { try { ctx.resume(); } catch (e) { } } return ctx; }
    var C = AC();
    if (!C) return null;
    try {
      ctx = new C();
      master = ctx.createGain(); master.gain.value = 1;
      var comp = ctx.createDynamicsCompressor ? ctx.createDynamicsCompressor() : null;
      if (comp) { comp.threshold.value = -12; comp.ratio.value = 4; master.connect(comp); comp.connect(ctx.destination); }
      else master.connect(ctx.destination);
      busNhac = ctx.createGain(); busNhac.gain.value = vol.nhac * 0.28; busNhac.connect(master);
      busSfx = ctx.createGain(); busSfx.gain.value = vol.hieu_ung * 0.7; busSfx.connect(master);
      var len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), s = 12345;
      for (var i = 0; i < len; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
      nhieu = buf;
    } catch (e) { ctx = null; }
    return ctx;
  }
  A.mo = mo;
  // mở khóa âm thanh ở lần chạm đầu (chính sách tự phát của trình duyệt)
  function moKhoa() {
    mo(); if (A._cho) { var c = A._cho; A._cho = null; A.nhac(c); }
    if (A._choTep && nhacTep && nhacTep.paused && !tamDung) { A._choTep = null; var p = nhacTep.play(); if (p && p.catch) p.catch(function () { }); }
  }
  document.addEventListener("pointerdown", moKhoa, true);
  document.addEventListener("keydown", moKhoa, true);

  A.dat = function (o) {
    for (var k in o) if (vol[k] !== undefined) vol[k] = CTP.clamp(Number(o[k]) || 0, 0, 1);
    if (busNhac) busNhac.gain.value = giaNhac();
    if (busSfx) busSfx.gain.value = vol.hieu_ung * 0.7;
    if (nhacTep) { try { nhacTep.volume = amNhac(); } catch (e) { } }
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ---------- Một nốt nhạc ----------
  function not(bus, t, f, dur, kieu, to, loc) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = kieu || "triangle";
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, to || 0.2), t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (loc) {
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = loc;
      o.connect(lp); lp.connect(g);
    } else o.connect(g);
    g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function tiengNhieu(t, dur, to, f1, f2) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
    s.buffer = nhieu; bp.type = "bandpass";
    bp.frequency.setValueAtTime(f1 || 1200, t);
    bp.frequency.exponentialRampToValueAtTime(f2 || 3000, t + dur);
    bp.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(to || 0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(busSfx);
    s.start(t); s.stop(t + dur + 0.05);
  }

  // ---------- Hiệu ứng ----------
  var SFX = {
    cham: function (t) { not(busSfx, t, 880, 0.08, "sine", 0.15); },
    nut: function (t) { not(busSfx, t, 660, 0.06, "sine", 0.12); not(busSfx, t + 0.05, 990, 0.08, "sine", 0.1); },
    nhat: function (t) { [76, 81, 88].forEach(function (m, i) { not(busSfx, t + i * 0.06, mtof(m), 0.25, "sine", 0.18); }); },
    lat: function (t) { tiengNhieu(t, 0.18, 0.25, 800, 2600); },
    dat: function (t) { not(busSfx, t, 520, 0.07, "triangle", 0.18); },
    sai: function (t) { not(busSfx, t, 392, 0.14, "sine", 0.16); not(busSfx, t + 0.12, 330, 0.2, "sine", 0.14); },
    dung: function (t) { [72, 76, 79, 84].forEach(function (m, i) { not(busSfx, t + i * 0.07, mtof(m), 0.3, "triangle", 0.18); }); },
    sang: function (t) { [79, 83, 86, 91, 95].forEach(function (m, i) { not(busSfx, t + i * 0.05, mtof(m), 0.5, "sine", 0.14); }); },
    phep: function (t) { tiengNhieu(t, 0.6, 0.3, 400, 5000); [67, 74, 79, 86].forEach(function (m, i) { not(busSfx, t + 0.15 + i * 0.08, mtof(m), 0.6, "sine", 0.15); }); },
    nhan: function (t) { [84, 88, 91].forEach(function (m, i) { not(busSfx, t + i * 0.08, mtof(m), 0.35, "square", 0.06, 3000); }); },
    trang: function (t) { tiengNhieu(t, 0.25, 0.18, 2000, 600); },
    mo: function (t) { not(busSfx, t, 523, 0.15, "triangle", 0.15); not(busSfx, t + 0.1, 784, 0.25, "triangle", 0.15); },
    chon: function (t) { [67, 72].forEach(function (m, i) { not(busSfx, t + i * 0.09, mtof(m), 0.3, "triangle", 0.18); }); },
    ket: function (t) {
      [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach(function (ch, i) {
        ch.forEach(function (m) { not(busSfx, t + i * 0.32, mtof(m), i === 3 ? 1.6 : 0.4, "triangle", 0.1); });
      });
    }
  };
  var lanCuoi = {};
  // 3/12: nhạc nền, hiệu ứng bằng tệp thật (www/am-thanh/ds.json → nhac/<chủ đề>.mp3, sfx/<tên>.mp3); thiếu tệp thì tổng hợp như cũ
  var TEP = { nhac: {}, sfx: {} }, hoSfx = {};
  A.napTep = function () {
    CTP.loadJSON("am-thanh/ds.json", function (d) { TEP = d || TEP; TEP.nhac = TEP.nhac || {}; TEP.sfx = TEP.sfx || {}; if (dangPhat && TEP.nhac[dangPhat]) { var t = dangPhat; dangPhat = null; A.nhac(t); } }, function () { });
  };
  function sfxTep(ten) {
    var src = TEP.sfx[ten]; if (!src || typeof Audio !== "function") return false;
    var ds = hoSfx[ten] || (hoSfx[ten] = []), a = null;
    for (var i = 0; i < ds.length; i++) if (ds[i].paused || ds[i].ended) { a = ds[i]; break; }
    if (!a) { if (ds.length >= 3) a = ds[0]; else { a = new Audio("am-thanh/" + src); a.preload = "auto"; ds.push(a); } }
    try { a.volume = Math.min(1, vol.hieu_ung * 0.85); a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () { }); } catch (e) { return false; }
    return true;
  }
  A.sfx = function (ten) {
    if (tamDung || vol.hieu_ung <= 0) return;
    var bay = Date.now();
    if (lanCuoi[ten] && bay - lanCuoi[ten] < 60) return;
    lanCuoi[ten] = bay;
    if (sfxTep(ten)) return;
    if (!mo()) return;
    var f = SFX[ten]; if (!f) return;
    try { f(ctx.currentTime + 0.01, API); } catch (e) { baoLoi("hiệu ứng " + ten, e); }
  };
  // Lỗi trong chủ đề, hiệu ứng tổng hợp: báo một lần ra console (không làm dừng game)
  var daBao = {};
  function baoLoi(noi, e) { if (daBao[noi]) return; daBao[noi] = true; try { console.error("audio.js: " + noi + ": " + e); } catch (e2) { } }
  // Có hiệu ứng tên này không (tệp thật hoặc tổng hợp)
  A.coSfx = function (ten) { return !!(TEP.sfx[ten] || SFX[ten]); };
  // Phát hiệu ứng riêng nếu có, không thì hiệu ứng dự phòng (ví dụ "phep_ROCKET" rồi "phep")
  A.sfxHoac = function (ten, duPhong) { A.sfx(A.coSfx(ten) ? ten : duPhong); };

  // ---------- Nhạc nền: hòa âm nhẹ + giai điệu ngũ cung, mỗi chủ đề một thang, nhịp, bộ hợp âm ----------
  var CHU_DE = {
    menu: { bpm: 84, goc: 60, thang: [0, 2, 4, 7, 9], hop: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], kieu: "sine" },
    dong: { bpm: 76, goc: 62, thang: [0, 2, 4, 7, 9], hop: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], kieu: "sine" },
    rung: { bpm: 88, goc: 57, thang: [0, 3, 5, 7, 10], hop: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]], kieu: "triangle" },
    bien: { bpm: 70, goc: 60, thang: [0, 2, 4, 7, 9, 11], hop: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14]], kieu: "sine" },
    vui: { bpm: 100, goc: 65, thang: [0, 2, 4, 5, 7, 9], hop: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], kieu: "triangle" },
    ket: { bpm: 72, goc: 60, thang: [0, 2, 4, 7, 9], hop: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]], kieu: "sine" }
  };
  var dangPhat = null, hen = null, nhipKe = 0, tKe = 0, rngNhac = CTP.rng(7);
  // Đồ nghề cho chủ đề, hiệu ứng đăng ký từ ngoài (Season 2): nốt, tiếng nhiễu lọc, đổi cao độ, số ngẫu nhiên của bản nhạc
  var API = {
    ctx: function () { return ctx; },
    nhac: function () { return busNhac; },
    sfx: function () { return busSfx; },
    not: function (bus, t, f, dur, kieu, to, loc) { return not(bus, t, f, dur, kieu, to, loc); },
    nhieu: function (t, dur, to, f1, f2, bus) { return tiengNhieuBus(bus || busSfx, t, dur, to, f1, f2); },
    mtof: mtof,
    ngauNhien: function () { return rngNhac(); }
  };
  // Tiếng nhiễu lọc dải, đưa vào bus tùy chọn; lên tiếng chậm hơn tiengNhieu (hợp sóng biển, gió, sao chổi lướt)
  function tiengNhieuBus(bus, t, dur, to, f1, f2) {
    var s = ctx.createBufferSource(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
    s.buffer = nhieu; s.loop = true; bp.type = "bandpass";
    bp.frequency.setValueAtTime(f1 || 1200, t);
    bp.frequency.exponentialRampToValueAtTime(f2 || 3000, t + dur);
    bp.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(to || 0.2, t + Math.min(0.4, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(bus);
    s.start(t); s.stop(t + dur + 0.05);
  }
  function lapLich() {
    if (!dangPhat || !ctx) return;
    var cd = CHU_DE[dangPhat], nhip = 60 / cd.bpm;
    // chủ đề đăng ký có hàm buoc riêng: tự soạn từng nửa phách (o: số thứ tự nửa phách từ đầu bài, t: thời điểm, nhip: giây/phách)
    if (cd.buoc) {
      while (tKe < ctx.currentTime + 0.25) {
        try { cd.buoc(API, nhipKe, tKe, nhip, cd); } catch (e) { baoLoi("nhạc " + dangPhat, e); }
        tKe += nhip / 2;
        nhipKe++;
      }
      return;
    }
    while (tKe < ctx.currentTime + 0.25) {
      var o = nhipKe % 16, hop = cd.hop[Math.floor(nhipKe / 16) % cd.hop.length];
      if (o === 0) hop.forEach(function (n) { not(busNhac, tKe, mtof(cd.goc - 12 + n), nhip * 15.5, "sine", 0.07, 900); });
      if (o % 4 === 0) not(busNhac, tKe, mtof(cd.goc - 24 + hop[0]), nhip * 3.5, "triangle", 0.12, 600);
      if (o % 2 === 0 && rngNhac() < 0.62) {
        var b = cd.thang[Math.floor(rngNhac() * cd.thang.length)] + (rngNhac() < 0.3 ? 12 : 0);
        not(busNhac, tKe, mtof(cd.goc + b), nhip * 1.6, cd.kieu, 0.09, 2400);
      }
      tKe += nhip / 2;
      nhipKe++;
    }
  }
  var nhacTep = null, tenNhacTep = null;
  function amNhac() { return Math.min(1, vol.nhac * 0.55); }
  function lamMo(a, tu, den, ms, xong) {
    var t0 = Date.now();
    var id = setInterval(function () { var k = Math.min(1, (Date.now() - t0) / ms); try { a.volume = Math.max(0, tu + (den - tu) * k); } catch (e) { } if (k >= 1) { clearInterval(id); if (xong) xong(); } }, 50);
  }
  function phatNhacTep(ten) {
    if (tenNhacTep === ten && nhacTep) { if (nhacTep.paused && !tamDung) { var p0 = nhacTep.play(); if (p0 && p0.catch) p0.catch(function () { A._choTep = ten; }); } return true; }
    var src = TEP.nhac[ten]; if (!src || typeof Audio !== "function") return false;
    var cu = nhacTep, moi = new Audio("am-thanh/" + src);
    moi.loop = true; moi.volume = 0; nhacTep = moi; tenNhacTep = ten;
    if (cu) lamMo(cu, cu.volume, 0, 1200, function () { try { cu.pause(); } catch (e) { } });
    if (!tamDung) { var p = moi.play(); if (p && p.catch) p.catch(function () { A._choTep = ten; }); }
    lamMo(moi, 0, amNhac(), 1500);
    return true;
  }
  // Đăng ký từ tệp riêng của một mùa (Season 2: nhac-s2.js):
  //   chu_de: { ten: { bpm, goc, thang, hop, kieu } hoặc { bpm, buoc: function (api, o, t, nhip, cd) } }
  //   sfx:    { ten: function (t, api) } (trùng tên thì thay hiệu ứng cũ)
  //   thay:   { "menu": "s2-giac-mo" } gọi chủ đề cũ thì phát chủ đề mới
  //   theo_so:{ 1: "s2-thuy" } chủ đề theo số chương ("so" của dữ liệu) khi kịch bản không ghi "nhac"
  //   bo_chu_de_cu: true  kịch bản ghi một trong sáu chủ đề sẵn có (menu, dong, rung…) thì vẫn dùng theo_so của chương
  var THAY = {}, THEO_SO = {}, BO_CU = false, CU = {};
  for (var kCu in CHU_DE) CU[kCu] = true;
  A.dangKy = function (o) {
    var k;
    o = o || {};
    for (k in (o.chu_de || {})) CHU_DE[k] = o.chu_de[k];
    for (k in (o.sfx || {})) SFX[k] = o.sfx[k];
    for (k in (o.thay || {})) THAY[k] = o.thay[k];
    for (k in (o.theo_so || {})) THEO_SO[k] = o.theo_so[k];
    for (k in (o.do_to || {})) DO_TO[k] = o.do_to[k];
    if (o.bo_chu_de_cu) BO_CU = true;
  };
  // Chủ đề nhạc của một truyện, chương: trường "nhac" của dữ liệu, rồi bảng theo số chương, rồi mặc định
  A.chuDe = function (d, macDinh) {
    var n = d && d.nhac, s = d && THEO_SO[d.so];
    if (n && BO_CU && CU[n] && s) n = null;
    return n || s || macDinh || "dong";
  };
  A.dsChuDe = function () { return Object.keys(CHU_DE); };
  // 9/12: nhạc tổng hợp của Season 2, 3 nhỏ hơn tệp mp3 Season 1 tới 20 dB, trên loa điện thoại gần như không nghe thấy.
  // Mỗi mùa khai hệ số độ to cho từng chủ đề (dangKy({ do_to: { ten: hệ số } }), đo bằng ffmpeg, đích khoảng -34 dB trên 250 Hz).
  var DO_TO = {};
  function giaNhac() { return vol.nhac * 0.28 * (DO_TO[dangPhat] || 1); }
  function datGiaNhac() { if (busNhac && ctx) { try { busNhac.gain.setTargetAtTime(giaNhac(), ctx.currentTime, 0.2); } catch (e) { busNhac.gain.value = giaNhac(); } } }
  A.nhac = function (ten) {
    if (THAY[ten] && CHU_DE[THAY[ten]]) ten = THAY[ten];
    if (!CHU_DE[ten]) ten = THAY.menu && CHU_DE[THAY.menu] ? THAY.menu : "menu";
    if (TEP.nhac[ten]) { dangPhat = null; if (phatNhacTep(ten)) return; }
    else if (nhacTep) { var c = nhacTep; nhacTep = null; tenNhacTep = null; lamMo(c, c.volume, 0, 1000, function () { try { c.pause(); } catch (e) { } }); }
    if (dangPhat === ten) return;
    if (!ctx || ctx.state !== "running") { A._cho = ten; if (!ctx) return; }
    dangPhat = ten; nhipKe = 0; tKe = ctx.currentTime + 0.1; rngNhac = CTP.rng(ten.length * 977); datGiaNhac();
    if (!hen) hen = setInterval(lapLich, 60);
  };
  A.dangNhac = function () { return tenNhacTep || dangPhat || A._cho || null; };   // 9/12: chủ đề đang phát (Album trả lại nhạc sau khi xem phim kết)
  A.tatNhac = function () { dangPhat = null; if (nhacTep) { var c = nhacTep; nhacTep = null; tenNhacTep = null; lamMo(c, c.volume, 0, 800, function () { try { c.pause(); } catch (e) { } }); } };

  // ---------- Giọng đọc ----------
  var bo = {}, thieu = {}, dangDoc = null, luot = 0, giongEn = null, giongVi = null, giongNu = null, giongNam = null;
  // 6/12: giọng máy theo giới tính người nói (data/giong-nv.json: ai → [nu|nam, cao độ]). Đoán giới tính giọng của máy theo tên.
  var TEN_NU = /zira|aria|jenny|michelle|ana|emma|ava|samantha|susan|hazel|karen|moira|tessa|victoria|allison|serena|libby|sonia|natasha|female|google us english$/i;
  var TEN_NAM = /david|mark|guy|davis|tony|jason|eric|roger|steffan|brian|andrew|christopher|alex|daniel|fred|george|ryan|thomas|william|male/i;
  function chonGiong() {
    if (!window.speechSynthesis || !speechSynthesis.getVoices) return;
    var ds = speechSynthesis.getVoices() || [], i, l, ten;
    giongEn = giongNu = giongNam = null;
    for (i = 0; i < ds.length; i++) {
      l = String(ds[i].lang || "").toLowerCase().replace("_", "-"); ten = String(ds[i].name || "");
      if (!giongVi && l.indexOf("vi") === 0) giongVi = ds[i];
      if (l !== "en-us") continue;
      if (!giongEn) giongEn = ds[i];
      if (/female/i.test(ten) || (TEN_NU.test(ten) && !/male/i.test(ten))) { if (!giongNu || (ds[i].localService && !giongNu.localService)) giongNu = ds[i]; }
      else if (TEN_NAM.test(ten)) { if (!giongNam || (ds[i].localService && !giongNam.localService)) giongNam = ds[i]; }
    }
    if (!giongEn) for (i = 0; i < ds.length; i++) if (String(ds[i].lang || "").toLowerCase().indexOf("en") === 0) { giongEn = ds[i]; break; }
  }
  var giongNV = {};
  A.napGiongNV = function () { CTP.loadJSON("data/giong-nv.json", function (d) { giongNV = d || {}; }, function () { }); };
  // Giọng, cao độ cho một người nói: thiếu giọng đúng giới tính thì dùng giọng còn lại và kéo cao độ (nam trầm xuống, nữ cao lên)
  function giongCua(ai) {
    var g = ai && giongNV[ai];
    if (!g) return { voice: giongEn, pitch: 1, gioi: "" };
    var muon = g[0] === "nam" ? giongNam : giongNu, pitch = g[1] || 1;
    if (!muon) { muon = g[0] === "nam" ? giongNu : giongNam; if (muon) pitch *= g[0] === "nam" ? 0.72 : 1.3; else muon = giongEn; }
    return { voice: muon, pitch: Math.max(0.5, Math.min(2, pitch)), gioi: g[0] };
  }
  if (window.speechSynthesis) {
    chonGiong();
    try { speechSynthesis.onvoiceschanged = chonGiong; } catch (e) { }
  }
  function ngung() {
    if (dangDoc) { try { dangDoc.pause(); } catch (e) { } dangDoc = null; }
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { }
  }
  // Tên Bịch trong câu tiếng Anh luôn đọc là "bick" /bɪk/. Máy gặp "Bich" thì đọc sai (thành "bitch", "bike" hoặc đánh vần),
  // nên đổi chữ ngay trước khi đưa cho máy đọc; chữ trên màn hình và tên tệp mp3 vẫn giữ nguyên.
  var TEN_BICH = /(^|[^a-z\u00c0-\u1ef9])b(?:i\u0323?|\u1ecb)ch(?:e(s))?(?![a-z\u00c0-\u1ef9])/gi;   // số nhiều "Biches" thành "Bicks"
  function chuDoc(text) { return String(text).replace(TEN_BICH, "$1Bick$2"); }
  A.chuDoc = chuDoc;
  function docMay(text, lang, l, ai) {
    if (l !== luot || tamDung) return;
    if (lang === "en") text = chuDoc(text);
    var gn = lang === "en" ? giongCua(ai) : null;
    if (lang === "en" && window.AndroidTTS && AndroidTTS.speak) {
      try {
        if (gn.gioi && typeof AndroidTTS.speakGiong === "function") AndroidTTS.speakGiong(text, "en-US", 0.85, gn.pitch, gn.gioi);
        else AndroidTTS.speak(text, "en-US", 0.85);
        return;
      } catch (e) { }
    }
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "vi" ? "vi-VN" : "en-US";
      u.rate = lang === "vi" ? 1 : 0.85;
      u.volume = vol.giong;
      var g = lang === "vi" ? giongVi : gn.voice;
      if (g) u.voice = g;
      if (gn) u.pitch = gn.pitch;
      speechSynthesis.speak(u);
    } catch (e) { }
  }
  // Đọc tiếng Anh: tệp voice/<slug>.mp3 nếu có, không thì đọc bằng máy (ai: người nói, để chọn giọng nam/nữ)
  A.doc = function (text, ai) {
    if (!text || vol.giong <= 0 || tamDung) return;
    var t = String(text).trim(), key = CTP.slug(t);
    if (!key) return;
    luot++; var l = luot;
    ngung();
    if (thieu[key] || typeof Audio !== "function") { docMay(t, "en", l, ai); return; }
    var a = bo[key];
    if (!a) { a = new Audio("voice/" + key + ".mp3"); a.preload = "auto"; bo[key] = a; }
    var hong = false;
    function loi(danhDau) { if (hong) return; hong = true; if (danhDau) { thieu[key] = true; delete bo[key]; } docMay(t, "en", l, ai); }
    a.onerror = function () { loi(true); };
    try {
      a.volume = vol.giong; a.currentTime = 0; dangDoc = a;
      var p = a.play();
      if (p && p.then) p.then(null, function (e) { loi(!(e && e.name === "NotAllowedError")); });
    } catch (e) { loi(true); }
  };
  // D57: thoại đã thu âm (ElevenLabs…): voice/thoai/<mã truyện>/<g>.mp3, chỉ phát khi voice/thoai/ds.json ghi g → h khớp
  // (câu đã sửa chữ sau khi thu thì quay về giọng máy). Không có tệp thì đọc như cũ (A.doc).
  var dsThu = {};
  A.napThuAm = function () { CTP.loadJSON("voice/thoai/ds.json", function (d) { dsThu = d || {}; }, function () { }); };
  A.coThuAm = function (dong) { return !!(dong && dong.g && dsThu[dong.g] && dsThu[dong.g] === dong.h); };
  A.docThoai = function (dong, text, ai) {
    ai = ai || (dong && dong.ai);
    if (!A.coThuAm(dong)) { A.doc(text, ai); return; }
    if (vol.giong <= 0 || tamDung) return;
    var key = "#" + dong.g; luot++; var l = luot;
    ngung();
    var a = bo[key];
    if (!a) { a = new Audio("voice/thoai/" + dong.g.split("_")[0] + "/" + dong.g + ".mp3"); a.preload = "auto"; bo[key] = a; }
    var hong = false;
    function loi() { if (hong) return; hong = true; delete dsThu[dong.g]; delete bo[key]; if (l === luot) A.doc(text, ai); }
    a.onerror = loi;
    try {
      a.volume = vol.giong; a.currentTime = 0; dangDoc = a;
      var p = a.play();
      if (p && p.then) p.then(null, function (e) { if (!(e && e.name === "NotAllowedError")) loi(); });
    } catch (e) { loi(); }
  };
  // Đọc tiếng Việt bằng giọng máy (nếu thiết bị có giọng vi)
  A.docVi = function (text) {
    if (!text || vol.giong <= 0 || tamDung) return;
    luot++; ngung(); docMay(String(text), "vi", luot);
  };
  A.coGiongVi = function () { chonGiong(); return !!giongVi; };
  A.giongCua = function (ai) { chonGiong(); var g = giongCua(ai); return { ten: g.voice && g.voice.name, pitch: g.pitch, gioi: g.gioi }; };   // để kiểm thử
  A.ngungDoc = ngung;

  A.dung = function () { tamDung = true; ngung(); if (nhacTep) { try { nhacTep.pause(); } catch (e) { } } if (ctx && ctx.suspend) { try { ctx.suspend(); } catch (e) { } } };
  A.tiep = function () { tamDung = false; if (nhacTep) { var p = nhacTep.play(); if (p && p.catch) p.catch(function () { A._choTep = tenNhacTep; }); } if (ctx && ctx.resume) { try { ctx.resume(); } catch (e) { } } };
  document.addEventListener("visibilitychange", function () { if (document.hidden) A.dung(); else A.tiep(); });
})();
