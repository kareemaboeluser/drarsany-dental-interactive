(function(){
  "use strict";
  var d=document.documentElement;
  var qs=new URLSearchParams(location.search);
  var OFF=(qs.get('off')||'').split(/[,\s]+/).filter(Boolean);
  if(OFF.length) d.setAttribute('data-off',OFF.join(' '));
  var off=function(k){return OFF.indexOf(k)>-1;};
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=matchMedia('(hover: hover) and (pointer: fine)').matches;
  var root=d.style;
  var WA='https://wa.me/201223000097?text=';

  /* ---------- 1. one pointer state, read by many ---------- */
  var cur=document.querySelector('.cur'), curLabel=cur?cur.querySelector('span'):null;
  var mags=[].slice.call(document.querySelectorAll('[data-magnetic]'));
  var pars=[].slice.call(document.querySelectorAll('[data-par]'));
  var light=!reduced&&!off('pointer');
  var lights=[].slice.call(document.querySelectorAll('.light,.band .glow'));
  var P={tx:innerWidth/2,ty:innerHeight*0.4,x:innerWidth/2,y:innerHeight*0.4,vx:0,vy:0,px:0,py:0,on:false,idle:0};

  function onMove(e){
    if(!fine&&!P.on) return;
    if(P.on){ P.vx=e.clientX-P.tx; P.vy=e.clientY-P.ty; }
    P.tx=e.clientX; P.ty=e.clientY; P.on=true; P.idle=0; start();
  }
  function start(){ if(!raf) raf=requestAnimationFrame(tick); }

  /* ---------- 2. scroll as force ---------- */
  var sy=window.scrollY, sv=0, lastT=performance.now(), forceOn=!reduced&&!off('force');
  function onScroll(){
    var now=performance.now(), dt=Math.max(8,now-lastT), y=window.scrollY;
    var v=(y-sy)/dt;            /* px per ms */
    sy=y; lastT=now;
    sv=Math.max(-1,Math.min(1,v/2.2));
    P.idle=0; start();
  }

  var raf=0, tickN=0;
  function tick(t){
    raf=0;
    /* pointer easing */
    if(light){
      P.x+=(P.tx-P.x)*0.16; P.y+=(P.ty-P.y)*0.16;
      P.vx*=0.86; P.vy*=0.86;
      if(lights.length){ for(var L=0;L<lights.length;L++){ var el2=lights[L];
        var bx=el2.__bx, by=el2.__by;
        el2.style.transform='translate3d('+(P.x+bx).toFixed(1)+'px,'+(P.y+by).toFixed(1)+'px,0)'; } }
      P.px=Math.max(-1,Math.min(1,(P.x/innerWidth-0.5)*2));
      P.py=Math.max(-1,Math.min(1,(P.y/innerHeight-0.5)*2));
      root.setProperty('--px',P.px.toFixed(3));
      root.setProperty('--py',P.py.toFixed(3));
      if(cur){
        cur.style.transform='translate3d('+P.x.toFixed(1)+'px,'+P.y.toFixed(1)+'px,0)';
      }
      for(var i=0;i<mags.length;i++){
        var m=mags[i], r=m.getBoundingClientRect();
        var cx=r.left+r.width/2, cy=r.top+r.height/2;
        var dx=P.tx-cx, dy=P.ty-cy, dist=Math.hypot(dx,dy);
        var reach=Math.max(r.width,r.height)*0.9+34;
        if(dist<reach&&dist>0.5){
          var f=(1-dist/reach)*0.34;
          m.style.transform='translate3d('+(dx*f).toFixed(1)+'px,'+(dy*f*0.7).toFixed(1)+'px,0)';
        } else if(m.style.transform){ m.style.transform=''; }
      }
      for(var j=0;j<pars.length;j++){
        var el=pars[j], k=parseFloat(el.getAttribute('data-k'))||10;
        el.style.transform='translate3d('+(P.px*k*-1).toFixed(2)+'px,'+(P.py*k*-1).toFixed(2)+'px,0)';
      }
    }
    /* scroll velocity -> force, with settle */
    var target=0;
    if(forceOn){
      var moving=Math.abs(sv)>0.02;
      if(!moving){ sv*=0.90; if(Math.abs(sv)<0.01) sv=0; }
      target=sv;
      root.setProperty('--sv',target.toFixed(4));
    }
    /* keep the loop alive only while something moves */
    var active=(light&&(Math.abs(P.tx-P.x)>0.3||Math.abs(P.ty-P.y)>0.3||Math.abs(P.vx)>0.2||Math.abs(P.vy)>0.2))||Math.abs(sv)>0.005;
    tickN++;
    if(active||tickN%30===0&&false){ if(!raf) raf=requestAnimationFrame(tick); }
    else { P.idle++; if(P.idle<400){ if(!raf) raf=requestAnimationFrame(tick);} }
  }

  if(light){ addEventListener('pointermove',onMove,{passive:true}); }
  if(forceOn){ addEventListener('scroll',onScroll,{passive:true}); }
  if(light||forceOn){ if(!raf) raf=requestAnimationFrame(tick); }

  /* cursor state by target */
  if(light){ lights.forEach(function(el){
      var r=el.getBoundingClientRect(); el.__bx=r.left+el.offsetWidth/2-0; el.__by=r.top+el.offsetHeight/2-0; }); }
  if(light&&cur){
    document.addEventListener('pointerover',function(e){
      var t=e.target.closest&&e.target.closest('[data-k]');
      if(t){ cur.setAttribute('data-k',t.getAttribute('data-k'));
        var L=t.getAttribute('data-klabel')||''; if(curLabel) curLabel.textContent=L; }
      else { cur.removeAttribute('data-k'); if(curLabel) curLabel.textContent=''; }
    },{passive:true});
    setTimeout(function(){ d.setAttribute('data-live','1'); },260);
  }

  /* ---------- 3. the arch: select, drag, long-press ---------- */
  var DATA={
    v:{n:'01',svc:'ابتسامة هوليوود والفينير',d:'القواطع والأنياب هي اللي بتشكّل شكل الابتسامة. الفينير تصميم تجميلي بيجمع التناسق والجمال والدقة الطبية، بتقنيات التجميل الرقمي اللي بيذكرها المركز.',wa:'فينير'},
    f:{n:'08',svc:'الحشوات التجميلية',d:'الضواحك هي أول سن بعد الأنياب، وبتتأثر بالتسوس وبالضغط. الحشوة التجميلية بتتختار بحسب الحالة بعد الكشف.',wa:'حشوة تجميلية'},
    e:{n:'04',svc:'علاج جذور الأسنان وحشو العصب',d:'الأضراس هي الأسنان اللي بتشيل قوة المضغ، وعلاج الجذور وحشو العصب من الخدمات اللي بيعدّدها المركز على موقعه.',wa:'علاج جذور'},
    g:{n:'02',svc:'زراعة الأسنان',d:'السن المفقود مش على الخريطة لأنه مش موجود. الزراعة الرقمية ثلاثية الأبعاد بتخطيط دقيق وتركيب آمن، ومعاها بدائل زي الجسور بتتحدد بعد الفحص.',wa:'زراعة أسنان'}
  };
  var card=document.getElementById('card'),
      cN=document.getElementById('c-num'), cS=document.getElementById('c-svc'),
      cT=document.getElementById('c-tooth'), cD=document.getElementById('c-desc'),
      cCTA=document.getElementById('c-cta'), cBody=card?card.querySelector('.c-body'):null,
      sel=null;

  function pick(key,label,el){
    var o=DATA[key]; if(!o) return;
    sel=key;
    cN.textContent=o.n; cS.textContent=o.svc;
    cT.textContent=label?('السن المختار: '+label):'';
    cD.textContent=o.d;
    cCTA.href=WA+encodeURIComponent('السلام عليكم، عايز أستشير بخصوص '+o.wa+' — وصلت من صفحة المركز.');
    card.setAttribute('data-on','');
    cBody.setAttribute('aria-hidden','false');
    var s=document.getElementById('i-svc');
    if(s){ for(var i=0;i<s.options.length;i++){ if(s.options[i].text.indexOf(o.svc.slice(0,8))>-1){ s.selectedIndex=i; break; } } }
    var all=document.querySelectorAll('.t');
    for(var j=0;j<all.length;j++){ all[j].setAttribute('aria-pressed', (el&&all[j]===el)?'true':'false'); }
  }

  var teeth=[].slice.call(document.querySelectorAll('.t'));
  teeth.forEach(function(t,i){
    t.addEventListener('click',function(e){
      if(t.dataset.dragged){ delete t.dataset.dragged; return; }
      pick(t.getAttribute('data-key'),t.getAttribute('data-label'),t);
    });
    t.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pick(t.getAttribute('data-key'),t.getAttribute('data-label'),t); }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        var n=(i+(e.key==='ArrowLeft'?1:-1)+teeth.length)%teeth.length;
        teeth[n].focus();
      }
    });
  });
  var gap=document.querySelector('.gapchip');
  if(gap){ gap.addEventListener('click',function(){ pick('g','',null);
      document.querySelectorAll('.t').forEach(function(x){x.setAttribute('aria-pressed','false');}); });
    gap.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){e.preventDefault();pick('g','',null);
      document.querySelectorAll('.t').forEach(function(x){x.setAttribute('aria-pressed','false');});} }); }

  /* drag to tilt the arch (one thumb) */
  var box=document.querySelector('[data-drag]');
  if(box&&!reduced&&!off('touch')){
    var g=document.getElementById('archg'), dragging=false, sx0=0, moved=0, target=0, cur2=0, raf2=0, pid=null, captured=false;
    function spring(){
      cur2+=(target-cur2)*0.18;
      if(Math.abs(target-cur2)<0.01){ cur2=target; }
      if(g) g.setAttribute('transform','rotate('+cur2.toFixed(2)+' 260 150)');
      if(cur2!==target){ raf2=requestAnimationFrame(spring); } else { raf2=0; }
    }
    function go(){ if(!raf2) raf2=requestAnimationFrame(spring); }
    box.addEventListener('pointerdown',function(e){
      if(e.target.closest('a')) return;
      dragging=true; sx0=e.clientX; moved=0; pid=e.pointerId; captured=false;
    });
    box.addEventListener('pointermove',function(e){
      if(!dragging) return;
      moved=e.clientX-sx0;
      if(!captured && Math.abs(moved)>7){ try{box.setPointerCapture(pid);captured=true;}catch(_){} }
      if(!captured) return;
      target=Math.max(-9,Math.min(9,moved*0.09));
      go();
      if(Math.abs(moved)>7){ box.dataset.moved='1'; }
    },{passive:true});
    function end(){
      if(!dragging) return;
      dragging=false;
      if(Math.abs(moved)>7){
        var t=document.elementFromPoint&&null;
        teeth.forEach(function(x){ if(x===document.activeElement) x.dataset.dragged='1'; });
        document.querySelectorAll('.t').forEach(function(x){ x.dataset.dragged='1'; setTimeout(function(){delete x.dataset.dragged;},400); });
      }
      target=0; go();
      setTimeout(function(){ delete box.dataset.moved; },60);
    }
    box.addEventListener('pointerup',end); box.addEventListener('pointercancel',end);
    box.addEventListener('pointerleave',function(){ if(dragging) end(); });
  }

  /* long-press peek (touch) */
  if(!off('touch')){
    var peek=document.createElement('div');
    peek.className='peek'; peek.setAttribute('aria-hidden','true');
    peek.style.cssText='position:fixed;z-index:70;pointer-events:none;background:#10140F;color:#F5F1E8;font-size:11.5px;padding:6px 10px;border-radius:3px;opacity:0;transform:translate(-50%,-140%) scale(.94);transition:opacity .18s,transform .18s;white-space:nowrap;font-weight:700;letter-spacing:.02em';
    document.body.appendChild(peek);
    var lt=0;
    document.querySelectorAll('.t').forEach(function(t){
      t.addEventListener('pointerdown',function(e){
        var lab=t.getAttribute('data-label');
        lt=setTimeout(function(){
          var r=t.getBoundingClientRect();
          peek.textContent=lab;
          peek.style.left=(r.left+r.width/2)+'px';
          peek.style.top=(r.top+r.height/2)+'px';
          peek.style.opacity='1'; peek.style.transform='translate(-50%,-140%) scale(1)';
          if(navigator.vibrate) try{navigator.vibrate(8);}catch(_){}
        },380);
      },{passive:true});
      ['pointerup','pointercancel','pointerleave'].forEach(function(ev){
        t.addEventListener(ev,function(){ clearTimeout(lt); peek.style.opacity='0'; peek.style.transform='translate(-50%,-140%) scale(.94)'; },{passive:true});
      });
    });
  }

  /* ---------- 4. named states: accordion ---------- */
  document.querySelectorAll('.svc button').forEach(function(b){
    var p=b.parentNode.querySelector('.panel');
    b.addEventListener('click',function(){
      var open=b.getAttribute('aria-expanded')==='true';
      b.setAttribute('aria-expanded',open?'false':'true');
      p.style.height=open?'0px':p.scrollHeight+'px';
      if(!open){ setTimeout(function(){ if(b.getAttribute('aria-expanded')==='true') p.style.height='auto'; },460); }
    });
  });

  /* ---------- 4b. named states: form ---------- */
  var form=document.getElementById('bkform');
  if(form){
    var bsend=document.getElementById('bsend'), done=document.getElementById('done'), dlink=document.getElementById('done-link');
    var name=document.getElementById('i-name'), tel=document.getElementById('i-tel'), svc=document.getElementById('i-svc'), note=document.getElementById('i-note');
    function bad(id,on){ var w=document.getElementById(id); if(!w) return;
      if(on){ w.setAttribute('data-bad',''); var i=w.querySelector('input,select'); if(i) i.setAttribute('aria-invalid','true'); }
      else { w.removeAttribute('data-bad'); var i2=w.querySelector('input,select'); if(i2) i2.removeAttribute('aria-invalid'); } }
    [['i-name','f-name'],['i-tel','f-tel']].forEach(function(pair){
      var el=document.getElementById(pair[0]);
      el.addEventListener('input',function(){ bad(pair[1],false); });
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var nv=name.value.trim(), tv=tel.value.replace(/[\s\-()]/g,'');
      var okName=nv.length>=2, okTel=/^01[0125]\d{8}$/.test(tv);
      bad('f-name',!okName); bad('f-tel',!okTel);
      if(!okName){ name.focus(); return; }
      if(!okTel){ tel.focus(); return; }
      var msg='السلام عليكم، أنا '+nv+'.'+
              '\nالموبايل: '+tv+
              '\nالخدمة: '+svc.value+
              (note.value.trim()?('\nملاحظة: '+note.value.trim()):'')+
              '\n(وصلت من صفحة المركز)';
      var url=WA+encodeURIComponent(msg);
      bsend.setAttribute('data-state','load'); bsend.setAttribute('aria-busy','true'); bsend.disabled=true;
      setTimeout(function(){
        try{ window.open(url,'_blank','noopener'); }catch(_){}
        bsend.setAttribute('data-state','done'); bsend.removeAttribute('aria-busy'); bsend.disabled=false;
        bsend.textContent='اتجهّزت ✓';
        done.setAttribute('data-show',''); dlink.href=url;
        setTimeout(function(){ bsend.removeAttribute('data-state'); bsend.textContent='افتح واتساب بالطلب'; },3200);
      },420);
    });
  }

  /* smooth anchor offset for sticky header */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href'); if(id.length<2) return;
      var el=document.querySelector(id); if(!el) return;
      e.preventDefault();
      var y=el.getBoundingClientRect().top+window.scrollY-72;
      window.scrollTo({top:y,behavior:reduced?'auto':'smooth'});
      history.replaceState(null,'',id);
    });
  });
})();
