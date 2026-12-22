/* Journey of the Dreams — standalone storybook icons. ES5 / Chrome 83. */
(function (root) {
  'use strict';
  var kit = root.DreamUI = root.DreamUI || {};
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/js\/icons\.js(?:\?.*)?$/, '') : './';
  var names = ['so','tui','den','bando','ruong','cup','rang','choi'];
  var spells = ['FIRE','WIND','WATER','ICE','LIGHT','THUNDER','EARTH','PLANT'];
  var labels = {so:'Từ Điển',tui:'Túi đồ',den:'Gợi ý',bando:'Bản đồ',ruong:'Kỷ vật',cup:'Kết cục',rang:'Cài đặt',choi:'Chơi',lui:'Quay lại',nha:'Về nhà',khoa:'Chưa mở',sao:'Ngôi sao',manh:'Mảnh chữ',cong:'Thêm',dong:'Đóng',loa:'Phát âm',phep:'Phép thuật',tich:'Hoàn thành',hoi:'Trợ giúp',khien:'Tiến độ',mat:'Hiện bản dịch',muiten:'Tiếp tục',huongdan:'Hướng dẫn',an:'Ẩn bản dịch',amthanh:'Tắt âm thanh',nhiemvu:'Nhiệm vụ',vitri:'Vị trí',dich:'Đích đến',luu:'Lưu',tailai:'Chơi lại',tim:'Tấm lòng',sachmo:'Từ đã học',vatpham:'Vật phẩm',tieuhao:'Tiêu hao',FIRE:'Lửa',WIND:'Gió',WATER:'Nước',ICE:'Băng',LIGHT:'Ánh sáng',THUNDER:'Sấm sét',EARTH:'Đất',PLANT:'Cây'};
  var shapes = {
    lui:'<path d="M38 22H17l9-9M17 22l9 9M19 22c22-3 34 8 25 25"/>',
    nha:"<ellipse fill=\"#8b704b\" stroke=\"none\" cx=\"32\" cy=\"57\" rx=\"27\" ry=\"4\"/><path fill=\"#486b50\" d=\"M7 47Q19 43 32 48q13-5 25-1v11q-13-4-25 0-13-4-25 0Z\"/><path fill=\"#f8e6bd\" d=\"M10 46q12-3 22 2 11-5 22-2v8q-12-3-22 1-11-4-22-1Z\"/><path stroke=\"#ad8a55\" stroke-width=\"1.5\" d=\"M13 50q9-2 16 1m6 0q8-3 16-1M32 49v7\"/><path fill=\"#b88a52\" d=\"M42 8h8v17h-8Z\"/><path stroke=\"#ead4a1\" stroke-width=\"1.5\" d=\"M44 11h4m-4 5h4\"/><path fill=\"#f0d7a2\" d=\"M15 25Q32 7 49 25v23H15Z\"/><path fill=\"#557449\" d=\"M8 29Q15 13 32 5q17 8 24 24l-10-3-14-11-14 11Z\"/><path stroke=\"#98ad70\" stroke-width=\"2\" d=\"M15 24q8-11 17-14 9 4 17 14M22 22l10-7 10 7\"/><path fill=\"#ad7444\" d=\"M25 48V36a7 7 0 0114 0v12Z\"/><path fill=\"#f7c66c\" d=\"M28 47V36a4 4 0 018 0v11Z\"/><path stroke=\"#825a3a\" stroke-width=\"1.5\" d=\"M32 33v14\"/><circle fill=\"#765337\" stroke=\"none\" cx=\"34\" cy=\"41\" r=\"1\"/><circle fill=\"#f6cc78\" cx=\"32\" cy=\"24\" r=\"4\"/><path stroke=\"#9c7345\" stroke-width=\"1.4\" d=\"M28 24h8M32 20v8\"/><path fill=\"#91a564\" stroke-width=\"1.5\" d=\"M17 47q-6-12 0-16 6 5 0 16Zm30 0q6-12 0-16-6 5 0 16Z\"/><path fill=\"#d5ab62\" stroke-width=\"1.4\" d=\"M9 36l2-4 2 4 4 2-4 2-2 4-2-4-4-2Z\"/>",
    khoa:'<rect fill="#d1a64e" x="15" y="28" width="34" height="27" rx="6"/><path d="M22 28V19a10 10 0 0120 0v9"/><path d="M32 38v7"/>',
    sao:'<path fill="#efc66a" d="M32 8l7 16 18 2-14 12 4 18-15-10-15 10 4-18L7 26l18-2z"/>',
    manh:'<path fill="#fff1cc" d="M15 8l37 5-5 44-38-5z"/><path d="M22 42l11-20 7 22M26 35l12 2"/>',
    cong:'<circle fill="#718b58" cx="32" cy="32" r="23"/><path stroke="#fff3d8" d="M20 32h24M32 20v24"/>',
    dong:'<circle fill="#bf6848" cx="32" cy="32" r="24"/><path stroke="#fff1cf" d="M23 23l18 18M41 23L23 41"/>',
    loa:'<path fill="#70a69a" d="M9 25h10l15-13v40L19 39H9z"/><path d="M42 23q12 9 0 18M49 15q22 17 0 34"/>',
    amthanh:'<path fill="#70a69a" d="M9 25h10l15-13v40L19 39H9z"/><path d="M43 26l13 13M56 26L43 39"/>',
    phep:'<path fill="#d1ac61" d="M15 51L43 23l6 6-28 28z"/><path fill="#f4d98e" d="M44 7l3 8 9 2-8 4-2 8-4-8-8-3 8-3z"/><path d="M17 12v10M12 17h10"/>',
    tich:'<circle fill="#7c985b" cx="32" cy="30" r="22"/><path fill="#b47947" d="M19 49l-3 13 12-9M45 49l3 13-12-9"/><path stroke="#fff1cc" d="M20 30l8 8 17-19"/>',
    hoi:'<circle fill="#f8e4b7" cx="32" cy="32" r="24"/><path d="M23 23c0-13 24-13 19 1-2 6-10 6-10 14M32 46v1"/>',
    khien:'<path fill="#6f9581" d="M10 13l22-5 22 5v19q-2 19-22 26Q12 51 10 32z"/><path stroke="#f9e8bf" d="M22 32l7 7 14-16"/>',
    mat:'<path fill="#fff1cd" d="M5 32q27-33 54 0Q32 65 5 32z"/><circle fill="#61988c" cx="32" cy="32" r="10"/><circle fill="#493c2a" cx="32" cy="32" r="3"/>',
    an:'<path fill="#fff1cd" d="M5 32q27-33 54 0Q32 65 5 32z"/><circle cx="32" cy="32" r="9"/><path d="M10 55L54 9"/>',
    muiten:'<path fill="#7b9b67" d="M8 25h27V13l22 19-22 19V39H8z"/>',
    huongdan:'<path fill="#f4dfad" d="M17 9h30l7 8-6 30 5 9H15l-7-9 8-30z"/><path d="M18 9c-15-3-12 15-2 13M47 47c-15-3-12 15-2 9M24 23h16M23 31h16M22 39h12"/>',
    nhiemvu:'<path fill="#f5e3b9" d="M15 9h34v47H15z"/><path fill="#8b9b62" d="M24 6h16v10H24z"/><path d="M23 27l3 3 5-6M35 28h7M23 39l3 3 5-6M35 40h7"/>',
    vitri:'<path fill="#b7664e" d="M32 57S12 37 12 24a20 20 0 0140 0c0 13-20 33-20 33z"/><circle fill="#f8e7ba" cx="32" cy="24" r="8"/>',
    dich:'<path d="M17 57V9"/><path fill="#bf7251" d="M18 11c13-10 19 9 34 0v24c-14 9-21-10-34 0z"/>',
    luu:'<rect fill="#7e996f" x="11" y="9" width="43" height="46" rx="6"/><path fill="#f6e7c9" d="M21 9h24v17H21zM20 38h26v17H20z"/><path d="M38 13v8"/>',
    tailai:'<path d="M48 24A21 21 0 1010 37M48 24V10M48 24H34"/>',
    tim:'<path fill="#c77b68" d="M32 55L11 34C-5 15 21 1 32 19 43 1 69 15 53 34z"/>',
    sachmo:'<path fill="#f8e9c6" d="M6 14q17-7 26 2 11-9 26-2v38q-15-7-26 0-10-7-26 0z"/><path d="M32 17v35M13 25l12 2M13 34l12 2M39 27l12-2M39 36l12-2"/>',
    vatpham:'<path fill="#c6a778" d="M10 23l22-12 22 12v27L32 60 10 50z"/><path d="M10 23l22 12 22-12M32 35v25M22 17l22 12v12"/>',
    tieuhao:'<path fill="#9bb9a1" d="M24 9h16v16l12 21q7 13-20 13T12 46l12-21z"/><path fill="#80acb8" d="M18 38q13 5 28 0l7 13q0 8-21 8T11 51z"/><path d="M23 9h18M28 20h8"/>',
    FIRE:'<path fill="#eb7943" d="M33 5q5 16-4 24 16-3 13-13 24 27 7 39-25 20-37-4-8-17 9-29-1 16 7 15 14-16 5-32z"/>',
    WIND:'<path stroke="#78ad9a" stroke-width="7" d="M9 24h27c20 0 18-22 4-17-7 3-3 11 1 9M7 35h39c18 0 11 24 0 18M12 46h16"/>',
    WATER:'<path fill="#4996bb" d="M32 5C26 20 9 32 12 45c4 22 37 20 40-1C54 31 36 18 32 5z"/><path stroke="#c9e8de" d="M23 39q-4 10 6 12"/>',
    ICE:'<path stroke="#79b7bf" stroke-width="5" d="M32 5v54M9 18l46 28M9 46l46-28M24 10l8 8 8-8M24 54l8-8 8 8M9 28l12-3-2-12M55 36l-12 3 2 12M9 36l12 3-2 12M55 28l-12-3 2-12"/>',
    LIGHT:'<circle fill="#e9b95c" cx="32" cy="32" r="13"/><path stroke="#cfa04d" d="M32 4v9M32 51v9M4 32h9M51 32h9M12 12l7 7M45 45l7 7M12 52l7-7M45 19l7-7"/>',
    THUNDER:'<path fill="#ab8abc" d="M35 4L10 37h21l-5 23 29-36H34z"/>',
    EARTH:'<path fill="#b88e57" d="M9 44L18 20l19-9 14 20 6 22H6z"/><path d="M18 20l13 15 20-4M31 35l-3 18M9 44l22-9"/>',
    PLANT:'<path stroke="#70965b" stroke-width="5" d="M32 55V28"/><path fill="#8eab60" d="M32 34Q8 34 9 10q24-2 23 24zM32 28q0-23 24-21 1 23-24 21z"/><path fill="#af895c" d="M12 59l5-9h29l7 9z"/>'
  };
  function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
  function svg(name, size) {
    return '<svg xmlns="http://www.w3.org/2000/svg" class="dream-icon" width="'+size+'" height="'+size+'" viewBox="0 0 64 64" aria-hidden="true"><g stroke="#665035" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">'+(shapes[name] || shapes.hoi)+'</g></svg>';
  }
  kit.base = base;
  kit.labels = labels;
  kit.spells = spells;
  kit.iconNames = names.concat(Object.keys(shapes));
  kit.svg = function(name, size) { return svg(name, Math.max(16, Math.min(512, Number(size) || 48))); };
  kit.icon = function (name, size) {
    size = Math.max(16, Math.min(512, Number(size) || 48));
    var index = names.indexOf(name), sheet = 'menu';
    if (index < 0) { index = spells.indexOf(name); sheet = 'spells'; }
    if (index < 0) return svg(name,size);
    return '<span class="dream-icon dream-atlas" aria-hidden="true" style="width:'+size+'px;height:'+size+'px;background-image:url(&quot;'+esc(base+'assets/'+sheet+'-atlas.png')+'&quot;);background-position:'+(index%4*100/3)+'% '+(index<4?0:100)+'%"></span>';
  };
  kit.iconElement = function(name,size) { var e=document.createElement('span');e.innerHTML=kit.icon(name,size);return e.firstChild; };
  kit.exportSVG = function(name) { return svg(name,64); };
}(window));
