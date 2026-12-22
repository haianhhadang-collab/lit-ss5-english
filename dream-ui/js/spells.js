/* Independent Canvas 2D renderer. No game-state mutation, no dependencies. */
(function(root){
  'use strict';
  var K=root.DreamUI=root.DreamUI||{};
  var colors={FIRE:'#ed8550',WIND:'#9ac7ac',WATER:'#509fc7',ICE:'#b6e3e5',LIGHT:'#edc36e',THUNDER:'#af92c7',EARTH:'#b18c5d',PLANT:'#80a25e'};
  function clamp(x,a,b){return Math.min(b,Math.max(a,x));}
  K.createSpellRenderer=function(host,settings){
    var settings=settings||{},cv=document.createElement('canvas'),ctx=cv.getContext('2d');
    if(!ctx)throw new Error('Canvas 2D không khả dụng');
    cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:30;';host.appendChild(cv);
    var width=1,height=1,ratio=1,job=null,raf=0,disposed=false,seq=0;
    var motion=root.matchMedia?root.matchMedia('(prefers-reduced-motion: reduce)'):null;
    function resize(){width=host.clientWidth||1;height=host.clientHeight||1;ratio=Math.min(root.devicePixelRatio||1,settings.maxDPR||2);cv.width=Math.round(width*ratio);cv.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);}
    resize();var ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;if(ro)ro.observe(host);else root.addEventListener('resize',resize);
    function point(p){return{x:clamp(p.x,0,1)*width,y:clamp(p.y,0,1)*height};}
    function clear(){ctx.clearRect(0,0,width,height);}
    function stroke(color,line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.lineCap='round';ctx.lineJoin='round';}
    function line(x1,y1,x2,y2,color,w){stroke(color,w);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
    function circle(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(.1,r),0,Math.PI*2);ctx.fill();}
    function leaf(x,y,a,s){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='#83a45e';ctx.strokeStyle='#557343';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-s,-s,s*1.7,0);ctx.quadraticCurveTo(s,s,0,0);ctx.fill();ctx.stroke();ctx.restore();}
    function snow(x,y,s,alpha){ctx.save();ctx.globalAlpha*=alpha;for(var i=0;i<6;i++){var a=i*Math.PI/3,ex=x+Math.cos(a)*s,ey=y+Math.sin(a)*s;line(x,y,ex,ey,'#d1eff0',2);for(var sign=-1;sign<=1;sign+=2){var bx=x+Math.cos(a)*s*.65,by=y+Math.sin(a)*s*.65;line(bx,by,bx+Math.cos(a+sign*.75)*s*.35,by+Math.sin(a+sign*.75)*s*.35,'#d1eff0',1.3);}}ctx.restore();}
    function rock(x,y,s){ctx.fillStyle='#ae8757';ctx.strokeStyle='#775d3f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-s,y+s*.3);ctx.lineTo(x-s*.7,y-s*.6);ctx.lineTo(x+s*.2,y-s);ctx.lineTo(x+s,y-s*.2);ctx.lineTo(x+s*.8,y+s*.4);ctx.closePath();ctx.fill();ctx.stroke();line(x-s*.7,y-s*.6,x+s*.1,y-s*.2,'#d4b180',2);}
    function drop(x,y,s){ctx.fillStyle='#73b9d2';ctx.strokeStyle='#377d9e';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y-s*1.4);ctx.bezierCurveTo(x+s*2,y+s,x-s*2,y+s,x,y-s*1.4);ctx.fill();ctx.stroke();}
    function impact(j,b,t,scale){
      var q=clamp((t-.62)/.38,0,1),radius=scale*(.3+q),id=j.id;
      ctx.globalAlpha*=Math.min(1,(1-t)*5);
      if(id==='ICE'){for(var k=0;k<6;k++)snow(b.x+Math.cos(k)*radius*.7,b.y+Math.sin(k)*radius*.5,8+q*14,1);}
      else if(id==='EARTH'){for(var r=0;r<5;r++){var z=clamp(q*2-r*.16,0,1);rock(b.x+(r-2)*scale*.43,b.y+scale*.2-z*scale*.5,scale*.28);}}
      else if(id==='PLANT'){for(var n=0;n<3;n++){var hh=scale*q*(.7+n*.13),xx=b.x+(n-1)*18;stroke('#66864b',4);ctx.beginPath();ctx.moveTo(xx,b.y+12);ctx.bezierCurveTo(xx-25,b.y-hh*.4,xx+26,b.y-hh*.8,xx,b.y-hh);ctx.stroke();leaf(xx,b.y-hh*.55,-.5,9*q);leaf(xx,b.y-hh*.8,2.9,10*q);}}
      else if(id==='LIGHT'){for(var l=0;l<10;l++){var aa=l*Math.PI/5;line(b.x+Math.cos(aa)*10,b.y+Math.sin(aa)*10,b.x+Math.cos(aa)*radius,b.y+Math.sin(aa)*radius,'#f4db9a',3);}}
      else if(id==='THUNDER'){stroke('#d4badf',3);ctx.beginPath();ctx.arc(b.x,b.y,scale*.45,0,Math.PI*2*q);ctx.stroke();line(b.x+4,b.y-17,b.x-7,b.y+2,'#f4d58c',4);line(b.x-7,b.y+2,b.x+8,b.y-1,'#f4d58c',4);line(b.x+8,b.y-1,b.x-4,b.y+18,'#f4d58c',4);}
      else if(id==='WATER'){for(var d=0;d<10;d++)drop(b.x+Math.sin(d*2.4)*radius,b.y-Math.abs(Math.cos(d*2.4))*scale*q+q*q*scale,3);stroke('#8bc6d7',2);ctx.beginPath();ctx.ellipse(b.x,b.y+14,radius,radius*.22,0,0,Math.PI*2);ctx.stroke();}
      else if(id==='WIND'){for(var w=0;w<7;w++){var wa=w*.9+q*5;leaf(b.x+Math.cos(wa)*radius,b.y+Math.sin(wa)*radius*.5,wa,6);}}
      else {for(var f=0;f<12;f++){circle(b.x+Math.sin(f*2.4)*radius*.6,b.y-q*scale-f*2,2+(f%3),'#f3b26b');}}
    }
    function paint(j,t){
      clear();var a=point(j.from),b=point(j.to),scale=clamp(Math.min(width,height)*.14,24,70),travel=clamp((t-.12)/.58,0,1),id=j.id,color=colors[id];
      ctx.save();ctx.globalAlpha=Math.min(t*8,1)*Math.min((1-t)*6,1);
      if(j.reduced){stroke(color,3);ctx.beginPath();ctx.arc(b.x,b.y,scale*.45,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff0c3';ctx.font='bold 17px Georgia';ctx.textAlign='center';ctx.fillText(id,b.x,b.y+6);ctx.restore();return;}
      // Paper letters assemble over the source before the spell departs.
      if(t<.34){ctx.save();ctx.globalAlpha*=1-t/.34;ctx.font='bold 14px Georgia';ctx.textAlign='center';for(var l=0;l<id.length;l++){var lx=a.x+(l-(id.length-1)/2)*18,ly=a.y-20-Math.sin(t*12+l)*4;ctx.fillStyle='#f9e9c4';ctx.fillRect(lx-8,ly-13,16,19);ctx.fillStyle='#554b33';ctx.fillText(id[l],lx,ly+1);}ctx.restore();}
      function pathPoint(u){return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u-Math.sin(u*Math.PI)*Math.min(height*.24,130)};}
      if(id==='THUNDER'){
        var end=pathPoint(travel),angle=Math.atan2(end.y-a.y,end.x-a.x);stroke('#a18ab8',7);ctx.beginPath();ctx.moveTo(a.x,a.y);for(var z=1;z<=10;z++){var v=z/10,jitter=z<10?(z%2?1:-1)*scale*.3:0;ctx.lineTo(a.x+(end.x-a.x)*v-Math.sin(angle)*jitter,a.y+(end.y-a.y)*v+Math.cos(angle)*jitter);}ctx.stroke();stroke('#f5df9f',2);ctx.stroke();
      }else if(id==='LIGHT'){
        var ep=pathPoint(travel),ang=Math.atan2(ep.y-a.y,ep.x-a.x),spread=scale*.35;var grad=ctx.createLinearGradient(a.x,a.y,ep.x+1,ep.y);grad.addColorStop(0,'rgba(242,196,99,0.08)');grad.addColorStop(1,'rgba(255,226,157,0.7)');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(ep.x+Math.sin(ang)*spread,ep.y-Math.cos(ang)*spread);ctx.lineTo(ep.x-Math.sin(ang)*spread,ep.y+Math.cos(ang)*spread);ctx.closePath();ctx.fill();
      }else if(id==='EARTH'){
        for(var e=0;e<7;e++){var et=e/7;if(et>travel)continue;var p=pathPoint(et);rock(p.x,p.y,scale*(.12+.07*Math.sin(t*5+e)));}
      }else if(id==='PLANT'){
        stroke('#93b96d',5);ctx.beginPath();for(var v=0;v<=36;v++){var u=travel*v/36,p=pathPoint(u);p.y+=Math.sin(u*22)*8;if(!v)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}ctx.stroke();for(var v=6;v<=36;v+=6){var u=travel*v/36,p=pathPoint(u);leaf(p.x,p.y+Math.sin(u*22)*8,v%12?-.7:2.8,scale*.2);}
      }else{
        var strands=id==='WIND'?3:2;
        for(var s=0;s<strands;s++){stroke(s===0?color:(id==='FIRE'?'#f8cf83':'#dbf0e5'),s===0?7:2);ctx.beginPath();for(var n=0;n<=36;n++){var u=travel*n/36,p=pathPoint(u),wave=Math.sin(u*20-t*8+s*2)*scale*(id==='WIND' ? .2 : .07);if(n===0)ctx.moveTo(p.x,p.y+wave);else ctx.lineTo(p.x,p.y+wave);}ctx.stroke();}
        for(var i=0;i<14;i++){var u=clamp(travel-i*.023,0,1),p=pathPoint(u),off=Math.sin(i*2.4+t*6)*scale*.15;ctx.globalAlpha*=.98;if(id==='ICE')snow(p.x,p.y+off,4+i%3,.8);else if(id==='WATER')drop(p.x,p.y+off,2+i%3);else if(id==='WIND'){if(i%3===0)leaf(p.x,p.y+off,t*3+i,5);}else circle(p.x,p.y+off,2+i%3,i%2?color:'#f6cc7c');}
      }
      if(t>.62)impact(j,b,t,scale);ctx.restore();
    }
    function finish(cancelled){var j=job;if(!j)return;job=null;cancelAnimationFrame(raf);raf=0;clear();var result={id:j.id,cancelled:!!cancelled};try{if(!cancelled&&j.onComplete)j.onComplete(result);}finally{j.resolve(result);}}
    function frame(now){if(!job||disposed)return;var j=job,t=clamp((now-j.start)/j.duration,0,1);paint(j,t);if(t>=(j.reduced ? .5 : .68)&&!j.hit){j.hit=true;if(j.onImpact){try{j.onImpact({id:j.id});}catch(e){finish(true);setTimeout(function(){throw e;},0);return;}}}if(job!==j)return;if(t>=1)finish(false);else raf=requestAnimationFrame(frame);}
    return {
      canvas:cv,
      cast:function(id,o){
        if(disposed)return Promise.reject(new Error('Renderer đã bị hủy'));
        if(!colors[id])return Promise.reject(new Error('Hệ phép không hợp lệ: '+id));
        o=o||{};var from=o.from||{x:.16,y:.8},to=o.to||{x:.76,y:.42};
        if(!isFinite(from.x)||!isFinite(from.y)||!isFinite(to.x)||!isFinite(to.y))return Promise.reject(new Error('Tọa độ phải là số hữu hạn'));
        finish(true);var reduced=settings.reducedMotion===undefined?!!(motion&&motion.matches):!!settings.reducedMotion;
        return new Promise(function(resolve){job={token:++seq,id:id,from:{x:from.x,y:from.y},to:{x:to.x,y:to.y},start:performance.now(),duration:reduced?450:clamp(Number(o.duration)||2100,800,10000),reduced:reduced,hit:false,onImpact:o.onImpact,onComplete:o.onComplete,resolve:resolve};raf=requestAnimationFrame(frame);});
      },
      cancel:function(){finish(true);},
      resize:resize,
      destroy:function(){finish(true);disposed=true;if(ro)ro.disconnect();else root.removeEventListener('resize',resize);if(cv.parentNode)cv.parentNode.removeChild(cv);}
    };
  };
}(window));
