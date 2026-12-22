// Journey of the Dreams · dieukien.js
// Bộ đọc biểu thức điều kiện dùng trong dữ liệu truyện (kết cục, điểm chạm, thẻ lựa chọn…).
// Chạy cả trong trình duyệt (gắn vào CTP.dk) lẫn Node (module.exports) để bot kiểm tra dùng chung luật.
//
// Cú pháp (giống HE-THONG-NHANH-VAT-PHAM.md mục 5, mở rộng thêm vài vị từ):
//   bieu_thuc := hoac ;  hoac := va ("or" va)* ;  va := phu ("and" phu)* ;  phu := "not" phu | don
//   don := "(" bieu_thuc ")" | "mac_dinh" | "true" | "false" | so_sanh | vi_tu
//   so_sanh := BIEN (>=|<=|>|<|==|=|!=) SO       BIEN: long, tomo, ky_vat, dem:MA (số MA trong túi)
//   vi_tu   := co:MA (có vật phẩm) | da:co_hieu (đã đặt cờ) | tu:EN (đã học từ) | phep:ID (trang phép đã sáng)
//              | nut:id (đã qua nút) | canh:id (đã vào cảnh) | manh:id (đã nhặt mảnh)
//              | nho:T4.PAPER (đã từng có vật PAPER ở truyện 4, D49)
"use strict";
(function (root) {
  var TOKEN = /\s*(\(|\)|>=|<=|==|!=|>|<|=|-?\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_:\-\.]*)/g;

  function tach(s) {
    var out = [], m, pos = 0;
    s = String(s);
    TOKEN.lastIndex = 0;
    while (pos < s.length) {
      TOKEN.lastIndex = pos;
      m = TOKEN.exec(s);
      if (!m || m.index !== pos) {
        if (/^\s*$/.test(s.slice(pos))) break;
        throw new Error("Điều kiện lỗi gần: '" + s.slice(pos) + "' trong '" + s + "'");
      }
      out.push(m[1]);
      pos = TOKEN.lastIndex;
    }
    return out;
  }

  // Dịch chuỗi điều kiện thành cây; ném lỗi nếu sai cú pháp
  function phanTich(s) {
    var t = tach(s), i = 0;
    function nhin() { return t[i]; }
    function lay() { return t[i++]; }
    function hoac() {
      var a = va();
      while (nhin() === "or") { lay(); a = { op: "or", a: a, b: va() }; }
      return a;
    }
    function va() {
      var a = phu();
      while (nhin() === "and") { lay(); a = { op: "and", a: a, b: phu() }; }
      return a;
    }
    function phu() {
      if (nhin() === "not") { lay(); return { op: "not", a: phu() }; }
      return don();
    }
    function don() {
      var k = lay();
      if (k === undefined) throw new Error("Điều kiện thiếu vế: '" + s + "'");
      if (k === "(") {
        var e = hoac();
        if (lay() !== ")") throw new Error("Thiếu ')' trong '" + s + "'");
        return e;
      }
      if (k === "mac_dinh" || k === "true") return { op: "true" };
      if (k === "false") return { op: "false" };
      var n = nhin();
      if (n === ">=" || n === "<=" || n === ">" || n === "<" || n === "==" || n === "=" || n === "!=") {
        lay();
        var so = lay();
        if (so === undefined || isNaN(Number(so))) throw new Error("So sánh thiếu số sau '" + k + n + "' trong '" + s + "'");
        return { op: "cmp", bien: k, ss: n === "=" ? "==" : n, so: Number(so) };
      }
      var c = k.indexOf(":");
      if (c > 0) return { op: "vt", loai: k.slice(0, c), ten: k.slice(c + 1) };
      throw new Error("Không hiểu '" + k + "' trong '" + s + "'");
    }
    var cay = hoac();
    if (i < t.length) throw new Error("Thừa '" + t.slice(i).join(" ") + "' trong '" + s + "'");
    return cay;
  }

  var boNho = {};
  function cay(s) {
    if (s === undefined || s === null || s === "") return { op: "true" };
    if (!boNho[s]) boNho[s] = phanTich(s);
    return boNho[s];
  }

  // ctx: { bien: function(ten) → số, vt: function(loai, ten) → bool }
  function tinh(node, ctx) {
    switch (node.op) {
      case "true": return true;
      case "false": return false;
      case "not": return !tinh(node.a, ctx);
      case "and": return tinh(node.a, ctx) && tinh(node.b, ctx);
      case "or": return tinh(node.a, ctx) || tinh(node.b, ctx);
      case "cmp": {
        var v = Number(ctx.bien(node.bien)) || 0, so = node.so;
        switch (node.ss) {
          case ">=": return v >= so; case "<=": return v <= so; case ">": return v > so;
          case "<": return v < so; case "==": return v === so; case "!=": return v !== so;
        }
        return false;
      }
      case "vt": return !!ctx.vt(node.loai, node.ten);
    }
    return false;
  }

  // Liệt kê các biến, vị từ dùng trong biểu thức (cho công cụ kiểm tra)
  function thanhPhan(s) {
    var out = [];
    (function di(n) {
      if (!n) return;
      if (n.op === "cmp") out.push({ loai: "bien", ten: n.bien });
      else if (n.op === "vt") out.push({ loai: n.loai, ten: n.ten });
      else { di(n.a); di(n.b); }
    })(cay(s));
    return out;
  }

  var dk = {
    phanTich: phanTich,
    kiem: function (s) { try { cay(s); return null; } catch (e) { return e.message; } },
    dung: function (s, ctx) { return tinh(cay(s), ctx); },
    thanhPhan: thanhPhan
  };

  if (typeof module !== "undefined" && module.exports) module.exports = dk;
  else { root.CTP = root.CTP || {}; root.CTP.dk = dk; }
})(typeof window !== "undefined" ? window : this);
