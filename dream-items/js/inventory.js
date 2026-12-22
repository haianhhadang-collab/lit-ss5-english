/* Independent assets and contextual lookup. ES5 / offline / no auto DOM mutation. */
(function(root){
  'use strict';
  var data=root.DreamInventoryData;if(!data)throw new Error('Nạp js/data.js trước inventory.js');
  var script=document.currentScript,base=script&&script.src?script.src.replace(/js\/inventory\.js(?:\?.*)?$/,''):'./';
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function px(n){return Math.max(16,Math.min(512,Number(n)||48));}
  function image(path,size,alt){var n=px(size);return '<img class="dream-item-image" src="'+esc(base+path)+'" width="'+n+'" height="'+n+'" alt="'+esc(alt||'')+'" draggable="false" style="display:inline-block;object-fit:contain;vertical-align:middle">';}
  function story(id){return data.aliases[id]||id;}
  var api={data:data,base:base,escape:esc,story:story};
  api.getItem=function(s,id){return (data.items[story(s)]||{})[id]||null;};
  api.itemHTML=function(s,id,size,options){var r=api.getItem(s,id),o=options||{};if(!r)return image('assets/ui/png/hoi.png',size,'Không có hình vật phẩm');return image(data.art[r.asset].png,size,o.decorative?'':o.masked?'Vật phẩm chưa biết':r.name);};
  api.artHTML=function(key,size,alt){var a=data.art[key];return a?image(a.png,size,alt):image('assets/ui/png/hoi.png',size,'Chưa có hình');};
  api.emojiHTML=function(emoji,size,options){var r=data.emoji[emoji]||data.emoji[String(emoji).replace(/\ufe0f/g,'')];return r?image(r.png,size,options&&options.decorative?'':r.name):image('assets/ui/png/hoi.png',size,'Ký hiệu chưa có trong danh mục');};
  api.itemURL=function(s,id){var r=api.getItem(s,id);return r?base+data.art[r.asset].png:null;};
  // Longest-match trie preserves family/occupation ZWJ sequences. No Unicode property regex required.
  var trie={};Object.keys(data.emoji).forEach(function(e){var n=trie;for(var i=0;i<e.length;i++){if(!n[e[i]])n[e[i]]={};n=n[e[i]];}n.value=e;});
  api.replaceText=function(text,size){var s=String(text),out='',plain='',i=0;while(i<s.length){var n=trie,j=i,match=null,end=i;while(j<s.length&&n[s[j]]){n=n[s[j++]];if(n.value){match=n.value;end=j;}}if(match){out+=esc(plain)+api.emojiHTML(match,size,{decorative:true});plain='';i=end;}else plain+=s[i++];}return out+esc(plain);};
  root.DreamItems=api;
}(window));
