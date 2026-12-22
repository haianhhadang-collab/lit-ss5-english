// Journey of the Dreams · giaodien.js
// 30/11: nối bộ giao diện cổ tích (www/dream-ui, bản gốc chu-thanh-phep/bo-giao-dien-co-tich-v1) vào game.
// - CTP.svg trả icon vẽ tay của bộ mới (giữ lớp "svg-bt" để CSS cũ đặt chỗ như trước); khóa nào bộ mới không có thì dùng icon cũ.
// - CTP.iconPhep(ma, co): icon minh họa của tám hệ phép (FIRE, WIND, WATER, ICE, LIGHT, THUNDER, EARTH, PLANT); hệ khác trả null.
"use strict";
(function () {
  var K = window.DreamUI;
  if (!K || !K.icon) return;
  var cu = CTP.svg, co = {};
  (K.iconNames || []).concat(K.spells || []).forEach(function (t) { co[t] = 1; });
  CTP.svg = function (ten, kc) {
    if (!co[ten]) return cu(ten, kc);
    return K.icon(ten, kc || 32).replace('class="dream-icon', 'class="svg-bt dream-icon');
  };
  CTP.svgCu = cu;
  // 6/12: Season 2 khai ảnh phép riêng ở CTP.CAU_HINH.hinh_phep { MA: đường dẫn }; Season 1 không khai thì như cũ.
  var rieng = (CTP.CAU_HINH && CTP.CAU_HINH.hinh_phep) || null;
  CTP.iconPhep = function (ma, kc) {
    if (rieng && rieng[ma]) {
      kc = kc || 40;
      return '<img class="icon-phep-rieng" src="' + rieng[ma] + '" width="' + kc + '" height="' + kc + '" alt="" draggable="false" style="display:inline-block;object-fit:contain;vertical-align:middle;pointer-events:none">';
    }
    if ((K.spells || []).indexOf(ma) < 0) return null;
    return K.icon(ma, kc || 40);
  };
  // Chỗ Season 1 vẫn hiện emoji của phép: chỉ đổi sang icon vẽ khi game có bộ ảnh phép riêng (đủ mọi phép), không thì trả null.
  CTP.iconPhepDu = function (ma, kc) { return rieng ? CTP.iconPhep(ma, kc) : null; };
  CTP.coHieuUngPhep = function (ma) { return !!K.createSpellRenderer && (K.spells || []).indexOf(ma) >= 0; };
  document.documentElement.classList.add("giao-dien-co-tich");
  CTP.GHI_CONG_ICON = "";        // giờ icon đã là bộ vẽ riêng của dự án (bo-giao-dien-co-tich-v1), không còn dùng game-icons
})();
