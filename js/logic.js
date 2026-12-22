// Journey of the Dreams · logic.js
// Luật chơi thuần (không đụng DOM, âm thanh): trạng thái ván, chạm, nhặt mảnh, ghép từ, chọn nghĩa, dùng phép,
// dùng vật phẩm, đi qua nút sơ đồ nhánh, chọn nhánh, tính kết cục. Giao diện (ui.js) và bot kiểm tra
// (tools/test-cac-duong.js) cùng gọi tệp này, nên đường bot đi được chính là đường bé chơi được.
//
// Mỗi hàm thao tác trả về mảng "ev" (sự kiện cho giao diện), xem CONTRACT.md mục 3.
// Dữ liệu truyện: DINH-DANG-KICH-BAN.md (bản đã biên dịch, www/data/*.json).
"use strict";
(function (root) {
  var dk = (typeof module !== "undefined" && module.exports) ? require("./dieukien.js") : root.CTP.dk;

  var L = {};

  // ---------- Trạng thái ----------
  // xuyen: trạng thái xuyên truyện lấy từ hồ sơ lúc bắt đầu ván (CONTRACT.md mục 3):
  //   { co: { "BOOK:vo-trai-hat": true }, ket: { "truyen-1": { "tron-ven": "..." } }, tra: { "truyen-4": { MA: true } } }
  L.moi = function (data, xuyen) {
    var st = {
      xuyen: xuyen || { co: {}, ket: {}, tra: {}, nho: {}, mang: {} }, tra: {}, ky_vat_truoc: 0,
      ma: data.ma, dinh_dang: 1,
      nut: null, nut_xong: {}, lich_su: [],
      canh: null, canh_da: {},
      co_hieu: {}, tui: {}, da_co: {}, diem: { long: 0, tomo: 0 },
      manh_lo: {}, manh: {}, tu_ghep: {}, tu: {}, phep: {},
      cham: {}, vat_hs: {}, o_xong: {}, vat_canh: {}, tt_xong: {},
      cho_chon: null, ket: null
    };
    return st;
  };

  // Bắt đầu ván mới: vào nút bat_dau
  // tuyChon (không bắt buộc): { bac: "de"|"vua"|"kho" } bậc đang chơi; thiếu thì theo bậc mặc định của truyện
  L.batDau = function (data, xuyen, tuyChon) {
    var st = L.moi(data, xuyen), ev = [];
    st.bac = (tuyChon && tuyChon.bac) || data.bac || "de";
    mangTheo(data, st);
    // phép đã học ở truyện trước: sáng sẵn từ đầu, không cần mảnh chữ ("ôn nhanh")
    for (var p in data.phep) if (data.phep[p].sang_san) st.phep[p] = true;
    vaoNut(data, st, data.so_do.bat_dau, ev);
    return { st: st, ev: ev };
  };

  // Phần 3 (D49): chương sau nhận lại điểm, vật bắt buộc, kỷ vật của chương trước (ảnh chụp lúc hết chương trước,
  // lưu ở hồ sơ xuyen.mang[<mã chương trước>]); chưa có ảnh chụp (chơi lẻ, bot) thì dùng mang_mac_dinh của chương.
  function mangTheo(data, st) {
    if (!data.mang_tu) return;
    var src = (st.xuyen.mang && st.xuyen.mang[data.mang_tu]) || data.mang_mac_dinh;
    if (!src) return;
    var d, ma;
    for (d in (src.diem || {})) st.diem[d] = src.diem[d];
    (src.da_co || []).forEach(function (m) { st.da_co[m] = true; });
    st.tui_an = {};
    for (ma in (src.tui || {})) {
      st.da_co[ma] = true;
      if (data.vat_pham[ma]) st.tui[ma] = src.tui[ma];
      else st.tui_an[ma] = src.tui[ma];      // chương này không khai báo: giữ ngầm để chương sau còn có
    }
    st.ky_vat_truoc = src.ky_vat || 0;
  }
  // Ảnh chụp để chương sau mang theo: điểm, vật còn trong túi, mọi vật đã từng có, số kỷ vật cộng dồn
  L.anhChup = function (data, st) {
    var tui = {}, ma;
    for (ma in (st.tui_an || {})) if (st.tui_an[ma] > 0) tui[ma] = st.tui_an[ma];
    for (ma in st.tui) if (st.tui[ma] > 0) tui[ma] = st.tui[ma];
    return { diem: JSON.parse(JSON.stringify(st.diem)), tui: tui, da_co: Object.keys(st.da_co), ky_vat: L.soKyVat(data, st) };
  };
  // Cờ nho:T<n>.<MÃ> – đã từng có vật MÃ ở truyện n (ghi lúc hết truyện n, D49). Bot đặt nho_tat_ca để thử nhánh vật thật.
  function nho(st, ten) {
    var x = st.xuyen || {};
    if (x.nho_tat_ca) return true;
    var m = /^T(\d+)\.(.+)$/.exec(ten);
    if (!m) return false;
    var k = x.nho && x.nho["truyen-" + m[1]];
    return !!(k && k[m[2]]);
  }

  // ---------- Điều kiện ----------
  function ctx(data, st) {
    return {
      bien: function (ten) {
        if (ten === "long" || ten === "tomo") return st.diem[ten] || 0;
        if (ten === "ky_vat") return L.soKyVat(data, st);
        if (ten.indexOf("dem:") === 0) return st.tui[ten.slice(4)] || 0;
        if (ten === "tra_chu_p2") return L.soTraChu(st);
        return st.diem[ten] || 0;
      },
      vt: function (loai, ten) {
        switch (loai) {
          case "co": return !!st.da_co[ten];            // đã từng có (kể cả đã trao, đã trả, đã dùng hết – D33)
          case "qua": return !!(st.xuyen.co && st.xuyen.co[ten]);   // cờ truyện trước để lại
          case "nho": return nho(st, ten);                         // đã từng có vật ở truyện cũ (D49)
          case "daket": {                                  // daket:<mã truyện>:<id kết>
            var c = ten.lastIndexOf(":");
            var kt = st.xuyen.ket && st.xuyen.ket[ten.slice(0, c)];
            return !!(kt && kt[ten.slice(c + 1)]);
          }
          case "da": return !!st.co_hieu[ten];
          case "tu": return !!st.tu[ten.toUpperCase()];
          case "phep": return !!st.phep[ten];
          case "nut": return !!st.nut_xong[ten] || st.nut === ten;
          case "canh": return !!st.canh_da[ten];
          case "manh": return !!st.manh[ten];
        }
        return false;
      }
    };
  }
  L.dung = function (data, st, bt) {
    if (bt === undefined || bt === null || bt === "") return true;
    return dk.dung(bt, ctx(data, st));
  };
  // Bộ đếm vật trả về đúng chủ (kết lớn Phần 2): các truyện trước (hồ sơ) + truyện đang chơi
  L.soTraChu = function (st) {
    var n = 0, ma, x = st.xuyen.tra || {};
    for (var t in x) if (t !== st.ma) for (ma in x[t]) if (x[t][ma]) n++;
    for (ma in st.tra) if (st.tra[ma]) n++;
    return n;
  };
  L.soKyVat = function (data, st) {
    var n = st.ky_vat_truoc || 0;
    for (var ma in st.da_co) {
      var v = data.vat_pham[ma];
      if (v && v.loai === "KY-VAT" && st.da_co[ma]) n++;
    }
    return n;
  };

  // ---------- Hành động trong dữ liệu ----------
  // Danh sách hành động: mỗi phần tử là một object có một khóa chính (xem DINH-DANG-KICH-BAN.md mục 6).
  function chay(data, st, ds, ev) {
    if (!ds) return;
    var nutLuc = st.nut;
    for (var i = 0; i < ds.length; i++) {
      var h = ds[i];
      if (!h) continue;
      if (st.ket) return;
      if (h.thoai) {
        var dong = h.thoai.filter(function (d) { return !d.khi || L.dung(data, st, d.khi); });
        if (dong.length) ev.push({ k: "thoai", dong: dong });
      }
      if (h.lo_manh) {
        var ids = [].concat(h.lo_manh);
        for (var j = 0; j < ids.length; j++) { st.manh_lo[ids[j]] = true; ev.push({ k: "lo_manh", id: ids[j] }); }
      }
      if (h.nhan) nhanVat(data, st, h.nhan, h.so || (data.vat_pham[h.nhan] && data.vat_pham[h.nhan].so_luong) || 1, ev);
      if (h.mat) matVat(data, st, h.mat, h.so || 1, ev);
      if (h.diem) {
        for (var d in h.diem) st.diem[d] = (st.diem[d] || 0) + h.diem[d];
        ev.push({ k: "diem", diem: h.diem });
      }
      if (h.dat) { [].concat(h.dat).forEach(function (f) { st.co_hieu[f] = true; }); ev.push({ k: "co_hieu" }); }
      if (h.bo) { [].concat(h.bo).forEach(function (f) { delete st.co_hieu[f]; }); ev.push({ k: "co_hieu" }); }
      if (h.am) ev.push({ k: "am", ten: h.am });
      if (h.hieu_ung) ev.push({ k: "hieu_ung", hu: h.hieu_ung });
      if (h.goi_y) ev.push({ k: "goi_y", text: h.goi_y });
      if (h.doc) ev.push({ k: "doc", text: h.doc });
      if (h.tranh) ev.push({ k: "tranh", tranh: h.tranh });
      if (h.neu !== undefined) {
        if (L.dung(data, st, h.neu)) chay(data, st, h.thi, ev);
        else chay(data, st, h.khong, ev);
      }
      if (h.di) { vaoCanh(data, st, h.di, ev); }
      if (h.ban_do) { ev.push({ k: "ban_do" }); }
      if (h.thu_thach) ev.push({ k: "thu_thach", hs: h.thu_thach, canh: st.canh });   // mở thử thách của điểm chạm (đặt cuối danh sách)
      if (h.tra) [].concat(h.tra).forEach(function (ma) { traVat(data, st, ma, ev); });
      if (h.xong_nut) { if (st.nut === nutLuc) xongNut(data, st, ev); return; }
      if (st.nut !== nutLuc) return;
    }
  }
  L.chay = function (data, st, ds) { var ev = []; chay(data, st, ds, ev); return ev; };

  function nhanVat(data, st, ma, so, ev) {
    var v = data.vat_pham[ma];
    if (!v) { ev.push({ k: "loi", text: "Thiếu vật phẩm " + ma }); return; }
    if (v.loai !== "TIEU-HAO" && (st.tui[ma] || 0) > 0) return;      // vật không tiêu hao chỉ giữ một
    var moi = !st.da_co[ma];
    st.tui[ma] = (st.tui[ma] || 0) + (v.loai === "TIEU-HAO" ? so : 1);
    st.da_co[ma] = true;
    ev.push({ k: "nhan", ma: ma, so: so, moi: moi });
  }
  // Trả vật về đúng chủ: rời túi nhưng vẫn tính đã có; ghi vào bộ đếm tra_chu_p2
  function traVat(data, st, ma, ev) {
    if (st.tra[ma]) return;
    if (!st.da_co[ma] && !(st.tui[ma] > 0)) return;     // chưa từng có thì không có gì để trả (VIEC-ENGINE 1)
    st.tra[ma] = true;
    if (st.tui[ma]) st.tui[ma] = 0;
    ev.push({ k: "tra", ma: ma });
  }
  function matVat(data, st, ma, so, ev) {
    if (!st.tui[ma]) return;
    st.tui[ma] = Math.max(0, st.tui[ma] - so);
    ev.push({ k: "mat", ma: ma, con: st.tui[ma] });
  }

  // ---------- Nút sơ đồ nhánh ----------
  function vaoNut(data, st, id, ev) {
    var n = data.nut[id];
    if (!n) { ev.push({ k: "loi", text: "Không có nút " + id }); return; }
    st.nut = id;
    st.canh = null;
    st.lich_su.push(id);
    if (n.diem) for (var d in n.diem) st.diem[d] = (st.diem[d] || 0) + n.diem[d];
    var thieu = (n.can || []).filter(function (ma) { return !(st.tui[ma] > 0) && !(st.tui_an && st.tui_an[ma] > 0); });
    if (thieu.length) ev.push({ k: "thieu", nut: id, ma: thieu });
    ev.push({ k: "nut", id: id });
    chay(data, st, n.vao, ev);
    if (st.nut !== id || st.ket) return;
    if (!n.canh || !n.canh.length) { xongNut(data, st, ev); return; }
    ev.push({ k: "vao_nut", id: id, canh: n.canh[0], thang: !!n.vao_thang });
  }

  function xongNut(data, st, ev) {
    var id = st.nut, n = data.nut[id];
    if (st.nut_xong[id]) return;
    // can_tu: phải ghép xong các từ này mới qua nút (D32)
    var thieuTu = (n.can_tu || []).filter(function (w) { return !st.tu[String(w).toUpperCase()]; });
    if (thieuTu.length) {
      ev.push({ k: "goi_y", text: { vi: "Còn phải ghép xong: " + thieuTu.join(", ").toUpperCase(), en: "Spell these first: " + thieuTu.join(", ").toUpperCase() } });
      ev.push({ k: "chua_qua", nut: id, tu: thieuTu });
      return;
    }
    // vật phẩm ghi ở "nhat" của nút mà cảnh chưa trao thì trao bù (giữ đúng sơ đồ nhánh)
    (n.nhat || []).forEach(function (ma) {
      if (st.da_co[ma]) return;
      var so = (n.so_luong && n.so_luong[ma]) || (data.vat_pham[ma] && data.vat_pham[ma].so_luong) || 1;
      nhanVat(data, st, ma, so, ev);
    });
    (n.tra || []).forEach(function (ma) { traVat(data, st, ma, ev); });                  // D34
    // D37: vật tiêu hao dùng ở nút. Dạng { MA: số } (dùng ngần ấy cái) hoặc [MA…] (dùng hết)
    if (n.dung && n.dung.length !== undefined) n.dung.forEach(function (ma) { if (st.tui[ma] > 0) matVat(data, st, ma, st.tui[ma], ev); });
    else if (n.dung) for (var mDung in n.dung) if (st.tui[mDung] > 0) matVat(data, st, mDung, n.dung[mDung], ev);
    st.nut_xong[id] = true;
    ev.push({ k: "xong_nut", id: id });
    var ra = n.ra || [];
    var kets = ra.filter(function (r) { return r.indexOf("ket:") === 0; }).map(function (r) { return r.slice(4); });
    if (kets.length) {
      var chon = null, i;
      for (i = 0; i < data.ket.length; i++) {
        var k = data.ket[i];
        if (kets.indexOf(k.id) < 0) continue;
        if (L.dung(data, st, k.dieu_kien)) { chon = k.id; break; }
      }
      if (!chon) chon = kets[kets.length - 1];
      st.ket = chon;
      st.canh = null;
      var kk = null;
      data.ket.forEach(function (x) { if (x.id === chon) kk = x; });
      // Cờ liên chương (Season 2): cờ ván "x.<tên>" đặt bằng {"dat": "x.<tên>"} được lưu cùng chỗ với "qua" của kết,
      // chương sau đọc bằng qua:x.<tên>. Giao diện ghi vào hồ sơ (choi.js ghiXuyen).
      ev.push({ k: "ket", id: chon, qua: (kk && kk.qua) || [], x: L.coLienChuong(st), tra: Object.keys(st.tra) });
      return;
    }
    // D49: nút đích có dieu_kien_vao sai thì bỏ khỏi lối ra; còn đúng một lối thì đi luôn ([NHÁNH-NHỚ] tự rẽ)
    var raDuoc = L.raDuoc(data, st, ra);
    if (raDuoc.length === 1) { vaoNut(data, st, raDuoc[0], ev); return; }
    st.cho_chon = id;
    st.canh = null;
    ev.push({ k: "lua_chon", nut: id });
  }
  L.raDuoc = function (data, st, ra) {
    var ok = ra.filter(function (r) { var n = data.nut[r]; return !n || !n.dieu_kien_vao || L.dung(data, st, n.dieu_kien_vao); });
    return ok.length ? ok : ra.slice();
  };
  // ---------- Chế độ kiểm thử (D54) ----------
  // Nhảy thẳng tới một nút sơ đồ (bỏ chờ chọn, bỏ kết), chạy đúng luồng vào nút như game thật
  L.nhayNut = function (data, st, id) {
    var ev = [];
    st.cho_chon = null; st.ket = null; st.canh = null;
    vaoNut(data, st, id, ev);
    return ev;
  };
  // Có sẵn mọi vật phẩm của truyện (tiêu hao: ít nhất 3)
  L.moiVat = function (data, st) {
    for (var ma in data.vat_pham) {
      var v = data.vat_pham[ma], so = v.loai === "TIEU-HAO" ? Math.max(3, v.so_luong || 1) : (v.so_luong || 1);
      st.tui[ma] = Math.max(st.tui[ma] || 0, so); st.da_co[ma] = true;
    }
  };
  L.moiPhep = function (data, st) { for (var p in data.phep) st.phep[p] = true; };
  L.moiTu = function (data, st) { for (var k in data.tu) st.tu[k] = true; };
  L.xongNut = function (data, st) { var ev = []; xongNut(data, st, ev); return ev; };

  // Các thẻ lựa chọn đang hiện (lọc theo điều kiện "khi"; nếu không thẻ nào đạt thì hiện tất cả)
  L.theChon = function (data, st) {
    if (!st.cho_chon) return [];
    var lc = data.nut[st.cho_chon].lua_chon;
    var raDuoc = L.raDuoc(data, st, data.nut[st.cho_chon].ra || []);
    var the = lc.the.filter(function (t) { return L.dung(data, st, t.khi) && raDuoc.indexOf(t.den) >= 0; });
    return the.length ? the : lc.the.slice();
  };
  L.chon = function (data, st, den) {
    var ev = [];
    if (!st.cho_chon) return ev;
    var the = L.theChon(data, st), t = null;
    for (var i = 0; i < the.length; i++) if (the[i].den === den) t = the[i];
    if (!t) return ev;
    st.cho_chon = null;
    ev.push({ k: "da_chon", den: den });
    chay(data, st, t.hanh_dong, ev);
    vaoNut(data, st, den, ev);
    return ev;
  };

  // ---------- Cảnh ----------
  // Cảnh nào vào được lúc này: cảnh của nút đang đi
  L.canhMo = function (data, st) {
    if (!st.nut || st.ket || st.cho_chon) return [];
    return (data.nut[st.nut].canh || []).filter(function (c, i) { return !data.mo_dan || i === 0 || st.canh_da[c]; });
  };
  function vaoCanh(data, st, id, ev) {
    var c = data.canh[id];
    if (!c) { ev.push({ k: "loi", text: "Không có cảnh " + id }); return; }
    if (!st.nut || st.ket || st.cho_chon || (data.nut[st.nut].canh || []).indexOf(id) < 0) { ev.push({ k: "loi", text: "Cảnh " + id + " không thuộc nút " + st.nut }); return; }
    var lanDau = !st.canh_da[id];
    st.canh = id;
    st.canh_da[id] = true;
    ev.push({ k: "di", canh: id });
    if (lanDau) chay(data, st, c.vao, ev);
    if (st.canh === id) chay(data, st, c.moi_lan, ev);
  }
  L.vaoCanh = function (data, st, id) {
    var ev = [];
    if (data.mo_dan && L.canhMo(data, st).indexOf(id) < 0) ev.push({ k: "loi", text: "Cảnh " + id + " chưa mở" });
    else vaoCanh(data, st, id, ev);
    return ev;
  };

  function khoa(canh, id) { return canh + "/" + id; }

  // Ảnh chụp những gì đang có trong cảnh (giao diện vẽ theo đây)
  L.xemCanh = function (data, st, id) {
    id = id || st.canh;
    var c = data.canh[id], out = { id: id, nen: c.nen, hs: [], manh: [], o: [], toi: [] };
    var i;
    if (c.nen_khac) for (i = 0; i < c.nen_khac.length; i++) if (L.dung(data, st, c.nen_khac[i].khi)) { out.nen = c.nen_khac[i].nen; break; }
    (c.diem_cham || []).forEach(function (h) {
      if (!L.dung(data, st, h.khi)) return;
      var k = khoa(id, h.id);
      if (h.bien_mat && st.cham[k] && !(h.thu_thach && !(st.tt_xong && st.tt_xong[k]))) return;
      if (h.bien_mat_khi_dung && st.vat_hs[k]) return;
      // 7/12: tranh đổi hẳn bố cục (nen_khac) thì điểm chạm theo vật trong tranh mới: vi_tri_khac: [{ khi, x, y, w, h }]
      var d = h, vk = (h.vi_tri_khac || []).filter(function (v) { return L.dung(data, st, v.khi); })[0];
      if (vk) { d = {}; for (var p in h) d[p] = h[p]; d.x = vk.x; d.y = vk.y; d.w = vk.w; d.h = vk.h; }
      out.hs.push({ d: d, lan: st.cham[k] || 0, da_dung: !!st.vat_hs[k], tt_xong: !!(st.tt_xong && st.tt_xong[k]) });
    });
    (c.manh || []).forEach(function (m) {
      if (st.manh[m.id] || !L.dung(data, st, m.khi)) return;
      if (laManhThua(st, m)) return;
      var lo = st.manh_lo[m.id] || m.lo.kieu === "san";
      out.manh.push({ d: m, tt: lo ? "hien" : m.lo.kieu });
    });
    (c.o_phep || []).forEach(function (o) {
      if (!L.dung(data, st, o.khi)) return;
      out.o.push({ d: o, xong: !!st.o_xong[khoa(id, o.id)] });
    });
    (c.vung_toi || []).forEach(function (v) { if (L.dung(data, st, v.khi)) out.toi.push(v); });
    return out;
  };
  // 6/12: điểm chạm còn việc phải làm không (chưa chạm, còn chờ vật, chưa qua thử thách, hoặc chạm nữa thì truyện còn đổi).
  // Giao diện giữ chùm sáng ở điểm như thế để màn nào cũng chỉ rõ chỗ chạm; tools/test-thieu-goi-y.js kiểm cùng luật này.
  function dauVet(st) { var c = {}, k; for (k in st) if (k !== "cham" && k !== "lich_su") c[k] = st[k]; return JSON.stringify(c); }
  L.conViec = function (data, st, h) {
    if ((h.d.can_vat && !h.da_dung) || (h.d.thu_thach && !h.tt_xong)) return true;
    if (!h.lan && !(h.d.ve && h.d.ve.an)) return true;      // ve.an: chi tiết phụ để kín, chỉ sáng khi truyện cần tới (chạm vào thì truyện đổi)
    if (h.lan && h.d.mot_lan && !h.d.lan_sau) return false;
    var s2 = JSON.parse(JSON.stringify(st)), truoc = dauVet(s2);
    cham(data, s2, h.d.id);
    return dauVet(s2) !== truoc;
  };
  // Mảnh trùng (cùng từ, cùng vị trí) mà đã nhặt bản khác thì không hiện nữa
  function laManhThua(st, m) {
    var key = m.tu + "#" + m.i;
    for (var id in st.manh) if (st.manh[id] === key) return true;
    return false;
  }

  // ---------- Chạm ----------
  // Các phép dò thử (conViec, chamDoi, loiDi) gọi thẳng hàm này, không qua L.cham, để ai bọc L.cham đếm lượt chạm thì không đếm nhầm.
  L.cham = cham;
  function cham(data, st, hsId) {
    var ev = [], c = data.canh[st.canh];
    if (!c) return ev;
    var h = timTheoId(c.diem_cham, hsId);
    if (!h || !L.dung(data, st, h.khi)) return ev;
    var k = khoa(st.canh, h.id);
    var lan = st.cham[k] || 0;
    if (h.bien_mat && lan && !(h.thu_thach && !(st.tt_xong && st.tt_xong[khoa(st.canh, h.id)]))) return ev;
    st.cham[k] = lan + 1;
    ev.push({ k: "cham", hs: h.id });
    st.tt_xong = st.tt_xong || {};
    if (h.thu_thach && !st.tt_xong[k]) {
      if (!lan) chay(data, st, h.hanh_dong, ev);
      if (!st.ket && st.canh) ev.push({ k: "thu_thach", hs: h.id, canh: st.canh });
      return ev;
    }
    if (h.can_vat && !st.vat_hs[k]) {
      if (h.hanh_dong && !lan) chay(data, st, h.hanh_dong, ev);
      else ev.push({ k: "goi_y", text: h.goi_y || { vi: "Hình như cần dùng một món đồ ở đây.", en: "You need an item here." }, can: h.can_vat });
      return ev;
    }
    if (h.can_vat) { chay(data, st, h.lan_sau, ev); return ev; }   // đã dùng vật: chỉ còn lời "lần sau"
    if (lan === 0) chay(data, st, h.hanh_dong, ev);
    else if (h.lan_sau) chay(data, st, h.lan_sau, ev);
    else if (!h.mot_lan) chay(data, st, h.hanh_dong, ev);
    return ev;
  }

  // ---------- Thử thách (chạm đúng lúc, chờ thời cơ, nghe từ chọn tranh) ----------
  // Giao diện chơi thử thách của điểm chạm; bé làm xong thì gọi hàm này để chạy "thanh_cong"
  // Thử thách có thể là một danh sách biến thể có "khi": lấy biến thể đầu tiên đúng (VIEC-ENGINE 5)
  L.thuThachCua = function (data, st, h) {
    var t = h && h.thu_thach;
    if (!t) return null;
    if (t.length === undefined) return t;
    for (var i = 0; i < t.length; i++) if (L.dung(data, st, t[i].khi)) return t[i];
    return t[t.length - 1] || null;
  };
  L.thuThachXong = function (data, st, hsId, canhId) {
    var ev = [], cid = canhId || st.canh, c = data.canh[cid];
    if (!c) return ev;
    var h = timTheoId(c.diem_cham, hsId);
    if (!h || !h.thu_thach) return ev;
    var k = khoa(cid, h.id);
    st.tt_xong = st.tt_xong || {};
    if (st.tt_xong[k]) return ev;
    st.tt_xong[k] = true;
    var tt = L.thuThachCua(data, st, h);
    ev.push({ k: "thu_thach_xong", hs: h.id });
    // Season 3: từ của Bóng Dở Dang không có mảnh để nhặt, bé điền xong chữ còn thiếu là học được từ ấy
    var td = tt && tt.kieu === "ke_tiep" && tt.dien && String(tt.dien.tu).toUpperCase();
    if (td && data.tu[td] && !st.tu[td] && !Object.keys(data.canh).some(function (x) { return (data.canh[x].manh || []).some(function (m) { return m.tu === td; }); })) {
      st.tu[td] = true; ev.push({ k: "tu_sang", tu: td });
    }
    chay(data, st, tt && tt.thanh_cong, ev);
    return ev;
  };

  // ---------- Mảnh chữ ----------
  L.chamManh = function (data, st, id) {
    var ev = [], c = data.canh[st.canh];
    if (!c) return ev;
    var m = timTheoId(c.manh, id);
    if (!m || st.manh[id] || !L.dung(data, st, m.khi)) return ev;
    var lo = st.manh_lo[id] || m.lo.kieu === "san";
    if (!lo) {
      if (m.lo.kieu === "cham") { st.manh_lo[id] = true; ev.push({ k: "lo_manh", id: id }); }
      else if (m.lo.kieu === "lat") { st.manh_lo[id] = true; ev.push({ k: "lo_manh", id: id, lat: true }); return ev; }
      else if (m.lo.kieu === "vat") {
        var v = data.vat_pham[m.lo.ma];
        ev.push({ k: "goi_y", can: m.lo.ma, text: m.lo.goi_y || { vi: "Chỗ này tối quá. Thử dùng " + (v ? v.en : m.lo.ma) + " xem!", en: "It is too dark. Try the " + (v ? v.en : m.lo.ma) + "." } });
        return ev;
      } else return ev;
    }
    st.manh[id] = m.tu + "#" + m.i;   // lưu "TỪ#vị trí" để biết mảnh nào của từ nào
    ev.push({ k: "nhat_manh", id: id, tu: m.tu, chu: m.chu });
    if (L.duManh(data, st, m.tu) && !st.tu[m.tu]) ev.push({ k: "du_manh", tu: m.tu });
    return ev;
  };

  // Các vị trí mảnh đã có của một từ (mảng bool theo thứ tự mảnh)
  L.manhCo = function (data, st, tu) {
    var w = data.tu[tu], co = [], i;
    for (i = 0; i < w.manh.length; i++) co.push(false);
    for (var id in st.manh) {
      var p = st.manh[id];
      if (typeof p !== "string") continue;
      var s = p.split("#");
      if (s[0] === tu) co[Number(s[1])] = true;
    }
    return co;
  };
  L.duManh = function (data, st, tu) {
    var co = L.manhCo(data, st, tu);
    for (var i = 0; i < co.length; i++) if (!co[i]) return false;
    return co.length > 0;
  };
  // Từ đã đủ mảnh mà chưa sáng (chờ ghép hoặc chờ chọn nghĩa)
  L.tuChoGhep = function (data, st) {
    var out = [];
    for (var tu in data.tu) if (!st.tu[tu] && L.duManh(data, st, tu)) out.push(tu);
    return out;
  };

  // ---------- Từ Điển: ghép, chọn nghĩa ----------
  // thuTu: mảng chuỗi mảnh theo thứ tự bé xếp. Trả { dung, sai: [chỉ số ô sai], ev }
  L.ghep = function (data, st, tu, thuTu) {
    var w = data.tu[tu], ev = [], sai = [];
    if (!w || !L.duManh(data, st, tu)) return { dung: false, sai: [], ev: ev };
    for (var i = 0; i < w.manh.length; i++) if (String(thuTu[i] || "").toUpperCase() !== w.manh[i].toUpperCase()) sai.push(i);
    if (sai.length) { ev.push({ k: "ghep_sai", tu: tu }); return { dung: false, sai: sai, ev: ev }; }
    st.tu_ghep[tu] = true;
    ev.push({ k: "ghep_dung", tu: tu });
    ev.push({ k: "doc", text: w.en });
    return { dung: true, sai: [], ev: ev };
  };
  L.chonNghia = function (data, st, tu, idx) {
    var w = data.tu[tu], ev = [];
    if (!w || !st.tu_ghep[tu]) return { dung: false, ev: ev };
    var o = w.nghia[idx];
    if (!o || !o.dung) { ev.push({ k: "nghia_sai", tu: tu }); return { dung: false, ev: ev }; }
    st.tu[tu] = true;
    ev.push({ k: "tu_sang", tu: tu });
    // đoạn gắn với lúc từ vừa sáng: chung cả truyện, rồi riêng cảnh đang đứng
    if (data.khi_tu_sang) chay(data, st, data.khi_tu_sang[tu] || data.khi_tu_sang["*"], ev);
    var cc = st.canh && data.canh[st.canh];
    if (cc && cc.khi_tu_sang) chay(data, st, cc.khi_tu_sang[tu] || cc.khi_tu_sang["*"], ev);
    xetPhep(data, st, ev);
    return { dung: true, ev: ev };
  };

  // ---------- Từ bắt buộc của trang phép theo bậc (Season 2) ----------
  // Dữ liệu có de_bo_tu_kho (bien-dich Season 2 bật mặc định): ở bậc Dễ, trang phép sáng khi đủ các từ trong tu_loi
  // có muc 1–2; từ muc 3 là "từ thưởng", nhặt và ghép được nhưng không chặn. Phép nào toàn từ muc 3 thì vẫn bắt buộc cả,
  // để phép nào cũng còn ít nhất một từ phải học. Bậc Vừa, Khó, hoặc dữ liệu không bật cờ (Season 1): cần đủ tu_loi.
  L.tuBatBuoc = function (data, st, p) {
    var loi = (data.phep[p] && data.phep[p].tu_loi) || [];
    if (!data.de_bo_tu_kho || (st.bac || data.bac || "de") !== "de") return loi.slice();
    var can = loi.filter(function (t) { var w = data.tu[t]; return !(w && w.muc >= 3); });
    return can.length ? can : loi.slice();
  };
  // Từ thưởng của một phép (có trong tu_loi nhưng không bắt buộc ở bậc đang chơi)
  L.tuThuong = function (data, st, p) {
    var can = L.tuBatBuoc(data, st, p);
    return ((data.phep[p] && data.phep[p].tu_loi) || []).filter(function (t) { return can.indexOf(t) < 0; });
  };
  // Sáng mọi trang phép đã đủ từ bắt buộc.
  // Season 3: trang có "hop": ["FIRE", "LIGHT"] là trang hợp thành. Đủ từ và đủ các trang trong hop đang sáng thì chưa sáng ngay
  // mà vào hàng chờ st.cho_hop, báo sự kiện hop_san; bé chồng các trang lên nhau (L.hopThanh) thì trang mới sáng.
  function xetPhep(data, st, ev) {
    for (var p in data.phep) {
      if (st.phep[p] || data.phep[p].hop) continue;
      var can = L.tuBatBuoc(data, st, p), du = true;
      for (var i = 0; i < can.length; i++) if (!st.tu[can[i]]) du = false;
      if (du) {
        st.phep[p] = true; ev.push({ k: "phep_sang", phep: p });
        if (data.khi_phep_sang) chay(data, st, data.khi_phep_sang[p], ev);
      }
    }
    xetHop(data, st, ev);
  }
  function xetHop(data, st, ev) {
    for (var p in data.phep) {
      var h = data.phep[p].hop;
      if (!h || st.phep[p] || (st.cho_hop && st.cho_hop[p])) continue;
      var du = L.tuBatBuoc(data, st, p).every(function (t) { return st.tu[t]; }) && h.every(function (x) { return st.phep[x]; });
      if (du) { st.cho_hop = st.cho_hop || {}; st.cho_hop[p] = true; ev.push({ k: "hop_san", phep: p }); }
    }
  }
  // Các trang đang chờ bé chồng
  L.choHop = function (st) { return Object.keys(st.cho_hop || {}).filter(function (p) { return st.cho_hop[p]; }); };
  // Bé chồng các trang gốc (cac) lên nhau: đúng và đủ công thức thì trang p sáng. Trả { dung, ev }
  L.hopThanh = function (data, st, p, cac) {
    var ev = [], h = (data.phep[p] && data.phep[p].hop) || [];
    if (!st.cho_hop || !st.cho_hop[p] || cac.length !== h.length || !h.every(function (x) { return cac.indexOf(x) >= 0; })) return { dung: false, ev: ev };
    delete st.cho_hop[p];
    st.phep[p] = true;
    ev.push({ k: "phep_sang", phep: p });
    if (data.khi_phep_sang) chay(data, st, data.khi_phep_sang[p], ev);
    xetHop(data, st, ev);                       // trang vừa sáng có thể là trang gốc của trang khác (STORY)
    return { dung: true, ev: ev };
  };
  // Đổi bậc giữa ván (Tùy chọn) hoặc khi mở lại ván đã lưu: hạ xuống Dễ có thể làm sáng trang phép ngay.
  // Lên bậc cao hơn không tắt trang đã sáng.
  L.datBac = function (data, st, bac) {
    var ev = [];
    if (bac) st.bac = bac;
    delete st.cho_hop;                          // mở lại ván khi trang hợp thành còn chờ: báo lại để bé chồng tiếp
    if (!st.ket && !st.cho_chon) xetPhep(data, st, ev);
    return ev;
  };
  // Các cờ liên chương "x.*" đang bật trong ván
  L.coLienChuong = function (st) {
    return Object.keys(st.co_hieu || {}).filter(function (f) { return f.indexOf("x.") === 0 && st.co_hieu[f]; });
  };

  // ---------- Phép ----------
  L.dungPhep = function (data, st, oId, phep) {
    var ev = [], c = data.canh[st.canh];
    if (!c) return ev;
    var o = timTheoId(c.o_phep, oId);
    if (!o || !L.dung(data, st, o.khi)) return ev;
    var k = khoa(st.canh, o.id);
    if (st.o_xong[k]) return ev;
    if (!st.phep[phep]) { ev.push({ k: "goi_y", text: { vi: "Trang phép thuật này chưa sáng. Tìm đủ từ rồi quay lại nhé!", en: "This power is not ready yet." } }); return ev; }
    var hop = [].concat(o.phep || []);
    if (hop.indexOf(phep) < 0) {
      ev.push({ k: "phep_sai", phep: phep, o: o.id });
      ev.push({ k: "goi_y", text: o.goi_y || { vi: "Phép thuật này chưa hợp. Thử phép thuật khác nhé!", en: "Try another power!" } });
      return ev;
    }
    st.o_xong[k] = true;
    st.co_hieu["o:" + o.id + ":" + phep] = true;       // điều kiện da:o:<ổ>:<PHÉP> biết đã dùng phép nào
    ev.push({ k: "phep", phep: phep, o: o.id });
    chay(data, st, o.ket_qua, ev);
    if (o.ket_qua_theo && o.ket_qua_theo[phep]) chay(data, st, o.ket_qua_theo[phep], ev);
    return ev;
  };

  // ---------- Vật phẩm ----------
  // Tác dụng của vật: một object hoặc danh sách; mỗi tác dụng có thể kèm dung_o (cảnh) và khi (điều kiện).
  function dsTacDung(v) { var t = v.tac_dung || {}; return t.length !== undefined ? t : [t]; }
  L.dsTacDung = dsTacDung;
  // Tác dụng dùng tại chỗ lúc này: tác dụng đầu tiên hợp cảnh và điều kiện (bỏ qua loại chỉ dùng trong Từ Điển)
  L.tacDung = function (data, st, v, loai) {
    var ds = dsTacDung(v), du = null;
    for (var i = 0; i < ds.length; i++) {
      var t = ds[i];
      if (loai && t.loai !== loai) continue;
      if (!loai && (t.loai === "goi_y_ghep" || t.loai === "bo_nhieu") && ds.length > 1) continue;
      var noi = t.dung_o || (ds.length === 1 ? v.dung_o : null);
      if (noi && noi.length && (!st.canh || noi.indexOf(st.canh) < 0)) { if (!du) du = t; continue; }
      if (t.khi && !L.dung(data, st, t.khi)) { if (!du) du = t; continue; }
      return t;
    }
    return loai ? null : (du || ds[0] || {});
  };
  // dich: { hs: id } kéo vào điểm chạm · { o: id } kéo vào ổ phép · null bấm "Dùng" tại chỗ
  L.dungVat = function (data, st, ma, dich) {
    var ev = [], v = data.vat_pham[ma];
    if (!v || !(st.tui[ma] > 0)) return ev;
    var c = data.canh[st.canh], td = L.tacDung(data, st, v), k;
    function tieuHao() { if (v.loai === "TIEU-HAO" && td.tieu_hao !== false) matVat(data, st, ma, 1, ev); }
    if (dich && dich.hs && c) {
      var h = timTheoId(c.diem_cham, dich.hs);
      k = h ? khoa(st.canh, h.id) : "";
      if (h && L.dung(data, st, h.khi) && [].concat(h.can_vat || []).indexOf(ma) >= 0 && !st.vat_hs[k]) {
        st.vat_hs[k] = true;
        ev.push({ k: "dung_vat", ma: ma, hs: h.id });
        tieuHao();
        chay(data, st, h.khi_dung_vat, ev);
        return ev;
      }
      if (td.loai !== "soi" && td.loai !== "chi_duong" && td.loai !== "loe") {
        ev.push({ k: "goi_y", text: { vi: "Ở đây không dùng " + v.en + " được.", en: "Not here." } });
        return ev;
      }
    }
    if (dich && dich.o && c) {
      var o = timTheoId(c.o_phep, dich.o);
      k = o ? khoa(st.canh, o.id) : "";
      if (o && L.dung(data, st, o.khi) && !st.o_xong[k] && [].concat(o.vat || []).indexOf(ma) >= 0) {
        st.o_xong[k] = true;
        st.co_hieu["o:" + o.id + ":" + ma] = true;
        ev.push({ k: "dung_vat", ma: ma, o: o.id });
        tieuHao();
        chay(data, st, o.ket_qua, ev);
        if (o.ket_qua_theo && o.ket_qua_theo[ma]) chay(data, st, o.ket_qua_theo[ma], ev);
        return ev;
      }
      ev.push({ k: "goi_y", text: { vi: "Ở đây không dùng " + v.en + " được.", en: "Not here." } });
      return ev;
    }
    // dùng tại chỗ theo tác dụng
    var noiDung = td.dung_o || (dsTacDung(v).length === 1 ? v.dung_o : null);
    if (noiDung && noiDung.length && st.canh && noiDung.indexOf(st.canh) < 0 && (td.loai === "soi" || td.loai === "chi_duong" || td.loai === "hanh_dong" || td.loai === "loe")) {
      ev.push({ k: "goi_y", text: { vi: "Ở đây chưa cần " + v.en + ".", en: "Not needed here." } });
      return ev;
    }
    switch (td.loai) {
      case "soi": {
        if (!c) break;
        var lo = [];
        (c.manh || []).forEach(function (m) {
          if (m.lo.kieu === "vat" && (!m.lo.ma || m.lo.ma === ma) && !st.manh_lo[m.id] && !st.manh[m.id] && L.dung(data, st, m.khi)) lo.push(m.id);
        });
        if (!lo.length) { ev.push({ k: "goi_y", text: { vi: "Ở đây không có chỗ nào tối cả.", en: "Nothing dark here." } }); break; }
        lo.forEach(function (id) { st.manh_lo[id] = true; ev.push({ k: "lo_manh", id: id }); });
        st.co_hieu["sang:" + st.canh] = true;
        ev.push({ k: "dung_vat", ma: ma, soi: true });
        tieuHao();
        chay(data, st, td.hanh_dong, ev);
        break;
      }
      case "chi_duong": {
        if (!c) break;
        k = khoa(st.canh, ma);
        if (td.moi_canh_mot_lan && st.vat_canh[k]) { ev.push({ k: "goi_y", text: { vi: "Chỗ này đã dùng " + v.en + " rồi.", en: "Already used here." } }); break; }
        var xem = L.xemCanh(data, st), dich2 = null;
        for (var i = 0; i < xem.manh.length; i++) { dich2 = xem.manh[i].d; break; }
        if (!dich2) { ev.push({ k: "goi_y", text: { vi: "Ở đây hết mảnh chữ rồi.", en: "No more letters here." } }); break; }
        st.vat_canh[k] = true;
        ev.push({ k: "dung_vat", ma: ma });
        ev.push({ k: "chi", id: dich2.id, x: dich2.x, y: dich2.y });
        tieuHao();
        break;
      }
      case "loe": {      // làm lóe cả vùng: mọi mảnh chưa nhặt trong cảnh lấp lánh; lo: true thì lộ luôn mảnh giấu
        if (!c) break;
        k = khoa(st.canh, ma);
        if (td.moi_canh_mot_lan && st.vat_canh[k]) { ev.push({ k: "goi_y", text: { vi: "Chỗ này đã dùng " + v.en + " rồi.", en: "Already used here." } }); break; }
        var ds = [];
        (c.manh || []).forEach(function (m) {
          if (st.manh[m.id] || !L.dung(data, st, m.khi) || laManhThua(st, m)) return;
          ds.push({ id: m.id, x: m.x, y: m.y });
          if (td.lo && !st.manh_lo[m.id] && (m.lo.kieu === "cham" || m.lo.kieu === "an" || m.lo.kieu === "vat")) { st.manh_lo[m.id] = true; ev.push({ k: "lo_manh", id: m.id }); }
        });
        if (!ds.length) { ev.push({ k: "goi_y", text: { vi: "Ở đây hết mảnh chữ rồi.", en: "No more letters here." } }); break; }
        st.vat_canh[k] = true;
        ev.push({ k: "dung_vat", ma: ma });
        ev.push({ k: "loe", ds: ds });
        tieuHao();
        chay(data, st, td.hanh_dong, ev);
        break;
      }
      case "doc_lai":
        ev.push({ k: "dung_vat", ma: ma });
        ev.push({ k: "doc_lai", tu: td.tu || [] });
        break;
      case "mo_tranh":
        ev.push({ k: "tranh", ma: ma, tranh: v.tranh || { icon: v.icon, ten: { vi: v.vi, en: v.en } } });
        break;
      case "so_chu":
        ev.push({ k: "mo_so_chu" });
        break;
      case "hanh_dong":
        if (!L.dung(data, st, td.khi)) { ev.push({ k: "goi_y", text: td.goi_y || { vi: "Chưa dùng được lúc này.", en: "Not now." } }); break; }
        ev.push({ k: "dung_vat", ma: ma });
        tieuHao();
        chay(data, st, td.hanh_dong, ev);
        break;
      case "goi_y_ghep":
      case "bo_nhieu":
        ev.push({ k: "goi_y", text: { vi: "Mở Từ Điển rồi dùng " + v.en + " khi ghép chữ nhé.", en: "Use it in the Dictionary." } });
        break;
      default:
        ev.push({ k: "goi_y", text: { vi: "Kéo " + v.en + " vào chỗ cần dùng.", en: "Drag it to where it is needed." } });
    }
    return ev;
  };
  // Dùng vật trong Từ Điển (bánh mì gợi ý, hạt sáng bỏ nghĩa nhiễu): giao diện tự làm phần hiển thị, ở đây chỉ trừ vật
  L.dungVatSoChu = function (data, st, ma) {
    var ev = [], v = data.vat_pham[ma];
    if (!v || !(st.tui[ma] > 0)) return ev;
    var td = L.tacDung(data, st, v, "goi_y_ghep") || L.tacDung(data, st, v, "bo_nhieu");
    if (!td) return ev;
    ev.push({ k: "dung_vat", ma: ma, so_chu: td.loai });
    if (v.loai === "TIEU-HAO" && td.tieu_hao !== false) matVat(data, st, ma, 1, ev);
    return ev;
  };

  // ---------- Việc làm được lúc này (bot và nút gợi ý 💡 dùng) ----------
  // Trả mảng theo thứ tự ưu tiên: { k: "chon"|"di"|"manh"|"ghep"|"phep"|"vat_o"|"vat_hs"|"soi"|"cham", ... }
  L.viecCo = function (data, st) {
    var out = [];
    if (st.ket) return out;
    if (st.cho_chon) {
      L.theChon(data, st).forEach(function (t) { out.push({ k: "chon", den: t.den }); });
      return out;
    }
    L.choHop(st).forEach(function (p) { out.push({ k: "hop", phep: p }); });
    L.tuChoGhep(data, st).forEach(function (tu) { out.push({ k: "ghep", tu: tu }); });
    if (!st.canh) {
      L.canhMo(data, st).forEach(function (id) { out.push({ k: "di", canh: id }); });
      return out;
    }
    var x = L.xemCanh(data, st), c = data.canh[st.canh];
    x.manh.forEach(function (m) {
      if (m.tt === "hien" || m.tt === "cham" || m.tt === "lat") out.push({ k: "manh", id: m.d.id, x: m.d.x, y: m.d.y });
    });
    x.o.forEach(function (o) {
      if (o.xong) return;
      [].concat(o.d.phep || []).forEach(function (p) { if (st.phep[p]) out.push({ k: "phep", o: o.d.id, phep: p, x: o.d.x, y: o.d.y }); });
      [].concat(o.d.vat || []).forEach(function (ma) { if (st.tui[ma] > 0) out.push({ k: "vat_o", o: o.d.id, ma: ma, x: o.d.x, y: o.d.y }); });
    });
    x.hs.forEach(function (h) {
      [].concat(h.d.can_vat || []).forEach(function (ma) { if (!h.da_dung && st.tui[ma] > 0) out.push({ k: "vat_hs", hs: h.d.id, ma: ma, x: h.d.x, y: h.d.y }); });
    });
    var toi = {};
    x.manh.forEach(function (m) { if (m.tt === "vat") toi[m.d.lo.ma] = true; });
    for (var ma in toi) if (st.tui[ma] > 0) out.push({ k: "soi", ma: ma });
    x.hs.forEach(function (h) { if (h.lan === 0) out.push({ k: "cham", hs: h.d.id, x: h.d.x, y: h.d.y, moi: true }); });
    x.hs.forEach(function (h) { if (h.d.thu_thach && !h.tt_xong) out.push({ k: "thu_thach", hs: h.d.id, x: h.d.x, y: h.d.y }); });
    x.hs.forEach(function (h) { if (h.lan > 0) out.push({ k: "cham", hs: h.d.id, x: h.d.x, y: h.d.y, moi: false }); });
    L.canhMo(data, st).forEach(function (id) { if (id !== st.canh) out.push({ k: "di", canh: id }); });
    return out;
  };

  // ---------- Việc nên làm tiếp (7/12) ----------
  // Trước đây nút Gợi ý lấy việc đầu tiên của viecCo: màn đã hết việc thì nó chỉ mãi vào vật đã chạm, không chỉ mũi tên sang màn còn việc.
  function chep(st) { return JSON.parse(JSON.stringify(st)); }
  function dauTruyen(st) { var c = {}, k; for (k in st) if (k !== "cham" && k !== "lich_su" && k !== "canh" && k !== "canh_da") c[k] = st[k]; return JSON.stringify(c); }
  function laLoiDi(d) { return !!d.di_toi && d.di_toi !== "*"; }
  // Chạm vào điểm này thì truyện có đổi không (không kể việc chỉ sang cảnh khác)
  function chamDoi(data, st, id) { var s2 = chep(st), t = dauTruyen(s2); cham(data, s2, id); return dauTruyen(s2) !== t; }
  // Việc thật sự còn lại trong cảnh đang đứng, theo thứ tự nên làm. Bỏ lối sang cảnh khác và vật chạm thêm cũng không có gì mới.
  L.viecCon = function (data, st) {
    if (!st.canh || st.ket || st.cho_chon) return [];
    var hs = {}, dau = [], cuoi = [];
    L.xemCanh(data, st).hs.forEach(function (h) { hs[h.d.id] = h; });
    L.viecCo(data, st).forEach(function (v) {
      if (v.k === "di" || v.k === "ghep" || v.k === "hop" || v.k === "chon") return;
      if (v.k !== "cham") { dau.push(v); return; }
      var h = hs[v.hs];
      if (laLoiDi(h.d)) return;
      if (h.d.di_toi) { if (chamDoi(data, st, v.hs)) cuoi.push(v); return; }          // "*": qua chặng sau
      if (v.moi ? !(h.d.ve && h.d.ve.an) || chamDoi(data, st, v.hs) : L.conViec(data, st, h) && chamDoi(data, st, v.hs)) dau.push(v);
    });
    return dau.concat(cuoi);
  };
  // { mã mũi tên: số chặng ngắn nhất tới cảnh còn việc, 0 = dẫn tới chỗ đã xong } của cảnh đang đứng.
  // Dò theo bề rộng: luôn biết lối ngắn nhất, nên theo Gợi ý không đi vòng giữa hai cảnh.
  L.loiDi = function (data, st) {
    var out = {};
    if (!st.canh || st.ket || st.cho_chon) return out;
    function loi(s) { return L.xemCanh(data, s).hs.filter(function (h) { return laLoiDi(h.d); }); }
    loi(st).forEach(function (h0) {
      var daDo = {}, hang = [{ st: st, id: h0.d.id, xa: 1 }];
      daDo[st.canh] = true; out[h0.d.id] = 0;
      while (hang.length) {
        var b = hang.shift(), s2 = chep(b.st);
        cham(data, s2, b.id);
        if (s2.cho_chon || s2.ket || s2.nut !== st.nut) { out[h0.d.id] = b.xa; return; }
        if (!s2.canh || daDo[s2.canh]) continue;
        if (!b.st.canh_da[s2.canh] || L.viecCon(data, s2).length) { out[h0.d.id] = b.xa; return; }
        daDo[s2.canh] = true;
        loi(s2).forEach(function (h) { hang.push({ st: s2, id: h.d.id, xa: b.xa + 1 }); });
      }
    });
    return out;
  };
  // Mã mũi tên gần chỗ còn việc nhất (null nếu không có)
  L.loiGan = function (loi) { var t = null; for (var id in loi) if (loi[id] && (!t || loi[id] < loi[t])) t = id; return t; };
  // Các cảnh mở trên bản đồ mà còn việc
  L.canhConViec = function (data, st) {
    return L.canhMo(data, st).filter(function (id) {
      if (!st.canh_da[id]) return true;
      var s2 = chep(st); s2.canh = id;
      return L.viecCon(data, s2).length > 0;
    });
  };
  // Một việc nên làm tiếp (nút Gợi ý, gợi ý khi đứng yên, dòng "việc tiếp theo" ở sảnh)
  L.nenLam = function (data, st) {
    var ds = L.viecCo(data, st), v = ds[0];
    if (!v || v.k === "chon" || v.k === "hop" || v.k === "ghep") return v;
    if (st.canh) {
      var con = L.viecCon(data, st);
      if (con.length) return con[0];
      var gan = L.loiGan(L.loiDi(data, st)), h = gan && L.xemCanh(data, st).hs.filter(function (x) { return x.d.id === gan; })[0];
      if (h) return { k: "cham", hs: h.d.id, x: h.d.x, y: h.d.y, loi_di: true };
    }
    var c = L.canhConViec(data, st).filter(function (id) { return id !== st.canh; })[0];
    return c ? { k: "di", canh: c } : v;
  };
  // Nhân vật trong cảnh còn chờ người chơi: chạm vào thì truyện đi tiếp
  L.nhanVatCho = function (data, st, h) {
    var d = h.d;
    if (d.can_vat && !h.da_dung) return [].concat(d.can_vat).some(function (ma) { return st.tui[ma] > 0; }) || chamDoi(data, st, d.id);
    if (d.thu_thach) return !h.tt_xong;
    if (h.lan && d.mot_lan && !d.lan_sau) return false;
    return chamDoi(data, st, d.id);
  };

  function timTheoId(ds, id) {
    if (!ds) return null;
    for (var i = 0; i < ds.length; i++) if (ds[i].id === id) return ds[i];
    return null;
  }
  L.tim = timTheoId;

  if (typeof module !== "undefined" && module.exports) module.exports = L;
  else root.CTP.L = L;
})(typeof window !== "undefined" ? window : this);
