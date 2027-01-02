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
  d.setAttribute('data-fine',fine?'1':'0');
  var WA='https://wa.me/201223000097?text=';
  var CSSV=getComputedStyle(d);
  var SPR={k:parseFloat(CSSV.getPropertyValue('--spring-k'))||190,
           c:parseFloat(CSSV.getPropertyValue('--spring-c'))||17};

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

  var forceEls=[].slice.call(document.querySelectorAll('[data-force]')),
      archSvg=document.querySelector('[data-drag] svg'),
      bandImg=document.querySelector('.band img'),
      lastSv=99;
  function paintForce(s){
    var i,sk='skewY('+(s*1.5).toFixed(3)+'deg) scaleY('+(1+s*0.014).toFixed(4)+')';
    for(i=0;i<forceEls.length;i++) forceEls[i].style.transform=sk;
    if(archSvg) archSvg.style.transform='scaleY('+(1+s*0.022).toFixed(4)+') translateY('+(s*-5).toFixed(2)+'px)';
    if(bandImg) bandImg.style.transform='translate3d(0,'+(s*14).toFixed(2)+'px,0) scale(1.06)';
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
    /* scroll velocity -> force, with settle (written straight to the few elements) */
    var target=0;
    if(forceOn){
      var moving=Math.abs(sv)>0.02;
      if(!moving){ sv*=0.90; if(Math.abs(sv)<0.01) sv=0; }
      target=sv;
      if(target!==lastSv){ lastSv=target; paintForce(target); }
    }
    /* keep the loop alive only while something moves */
    var active=(light&&(Math.abs(P.tx-P.x)>0.3||Math.abs(P.ty-P.y)>0.3||Math.abs(P.vx)>0.2||Math.abs(P.vy)>0.2))||Math.abs(sv)>0.005;
    tickN++;
    if(active||tickN%30===0&&false){ if(!raf) raf=requestAnimationFrame(tick); }
    else { P.idle++; if(P.idle<60){ if(!raf) raf=requestAnimationFrame(tick);} }
  }

  if(light){ addEventListener('pointermove',onMove,{passive:true}); }
  if(forceOn){ addEventListener('scroll',onScroll,{passive:true}); }
  if(light||forceOn){ if(!raf) raf=requestAnimationFrame(tick); }

  /* cursor state by target */
  if(light){ lights.forEach(function(el){
      var r=el.getBoundingClientRect(); el.__bx=r.left+r.offsetWidth/2-0; el.__by=r.top+r.offsetHeight/2-0; }); }
  if(light&&cur){
    document.addEventListener('pointerover',function(e){
      var t=e.target.closest&&e.target.closest('[data-k]');
      if(t){ cur.setAttribute('data-k',t.getAttribute('data-k'));
        var L=t.getAttribute('data-klabel')||''; if(curLabel) curLabel.textContent=L; }
      else { cur.removeAttribute('data-k'); if(curLabel) curLabel.textContent=''; }
    },{passive:true});
    setTimeout(function(){ d.setAttribute('data-live','1'); },260);
  }

  /* ---------- 3. the arch: the interaction produces an outcome ---------- */
  var DATA={
    v:{n:'01',svc:'ابتسامة هوليوود والفينير',d:'القواطع والأنياب هي اللي بتشكّل شكل الابتسامة. الفينير تصميم تجميلي بيجمع التناسق والجمال والدقة الطبية، بتقنيات التجميل الرقمي اللي بيذكرها المركز.',wa:'فينير'},
    f:{n:'08',svc:'الحشوات التجميلية',d:'الضواحك هي أول سن بعد الأنياب، وبتتأثر بالتسوس وبالضغط. الحشوة التجميلية بتتختار بحسب الحالة بعد الكشف.',wa:'حشوة تجميلية'},
    e:{n:'04',svc:'علاج جذور الأسنان وحشو العصب',d:'الأضراس هي الأسنان اللي بتشيل قوة المضغ، وعلاج الجذور وحشو العصب من الخدمات اللي بيعدّدها المركز على موقعه.',wa:'علاج جذور'},
    g:{n:'02',svc:'زراعة الأسنان أو جسر',d:'السن المفقود مش على الخريطة لأنه مش موجود. الزراعة الرقمية ثلاثية الأبعاد بتخطيط دقيق وتركيب آمن، ومعاها بدائل زي الجسور بتتحدد بعد الفحص.',wa:'زراعة أسنان'}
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
    card.setAttribute('data-on','');
    cBody.setAttribute('aria-hidden','false');
    var s=document.getElementById('i-svc');
    if(s){ for(var i=0;i<s.options.length;i++){ if(s.options[i].text.indexOf(o.svc.slice(0,8))>-1){ s.selectedIndex=i; break; } } }
  }

  /* ---- the plan: what he picks becomes a message he can send ---- */
  var KEY='arsany.plan.v1';
  var planEl=document.getElementById('plan'), plN=document.getElementById('pl-n'),
      plList=document.getElementById('pl-list'), plMsg=document.getElementById('pl-msg'),
      plCta=document.getElementById('pl-cta'), plClear=document.getElementById('pl-clear'),
      formEl=document.getElementById('bkform'), gapBtn=document.querySelector('.gapchip');
  var picked=[];

  function svcOf(k){ return DATA[k]?DATA[k].svc:''; }
  function fval(id){ var e=document.getElementById(id); return e?e.value:''; }

  function buildMsg(){
    var name=fval('i-name').trim(), tel=fval('i-tel').replace(/[\s\-()]/g,''), note=fval('i-note').trim();
    var L=['السلام عليكم دكتور أرساني،'];
    L.push((name?'أنا '+name+'. ':'')+'وصلت من صفحة المركز وعايز أستشير بخصوص:');
    var list=picked.slice(0,10);
    for(var i=0;i<list.length;i++){ L.push('• '+list[i].label+' — '+svcOf(list[i].key)); }
    if(picked.length>10) L.push('• وحاجات تانية في نفس الخريطة');
    if(tel) L.push('الموبايل: '+tel);
    if(note) L.push('ملاحظة: '+note);
    L.push('ممكن أعرف أقرب ميعاد كشف؟');
    if(picked.length) L.push('خطة الأسنان: '+encodeLink());
    return L.join('\n');
  }

  function render(){
    var n=picked.length, msg=buildMsg();
    var st=document.getElementById('pl-status');
    if(st){ st.textContent = n ? ('الخطة فيها '+n+(n===1?' سن':' أسنان')+': '+picked.map(function(p){return p.label;}).join('، ')) : 'الخطة فاضية.'; }
    if(plN) plN.textContent=n;
    if(planEl){ if(n) planEl.setAttribute('data-has',''); else planEl.removeAttribute('data-has'); }
    if(plList){
      while(plList.firstChild) plList.removeChild(plList.firstChild);
      if(!n){
        var li0=document.createElement('li'); li0.className='pl-empty';
        li0.textContent='لسه مختارتش سن. اضغط على أي سن فوق، وتقدر تختار أكتر من سن.';
        plList.appendChild(li0);
      }
      picked.forEach(function(p){
        var li=document.createElement('li');
        var b=document.createElement('b'); b.textContent=p.label;
        var s=document.createElement('span'); s.textContent=svcOf(p.key);
        var x=document.createElement('button'); x.type='button'; x.className='pl-x';
        x.setAttribute('aria-label','شيل '+p.label); x.textContent='×';
        x.addEventListener('click',function(){ unpick(p.id); });
        li.appendChild(b); li.appendChild(s); li.appendChild(x);
        plList.appendChild(li);
      });
    }
    if(plMsg) plMsg.textContent=n?msg:'الرسالة هتتكتب هنا لوحدها أول ما تختار سن.';
    var href=WA+encodeURIComponent(msg);
    if(plCta){ if(n){ plCta.href=href; plCta.removeAttribute('aria-disabled'); } else { plCta.href='#'; plCta.setAttribute('aria-disabled','true'); } }
    if(cCTA&&n) cCTA.href=href;
    if(docMode&&dbSum) dbSum.textContent=docSummary();
    applyFocus();
    save();
  }

  function idx(id){ for(var i=0;i<picked.length;i++){ if(picked[i].id===id) return i; } return -1; }
  function toothEl(label){ var ts=document.querySelectorAll('.t'); for(var i=0;i<ts.length;i++){ if(ts[i].getAttribute('data-label')===label) return ts[i]; } return null; }

  function toggle(id,label,key,el){
    var i=idx(id);
    if(i>-1){ picked.splice(i,1); }
    else { picked.push({id:id,label:label,key:key}); }
    if(el) el.setAttribute('aria-pressed', i>-1?'false':'true');
    pick(key,label,el);
    render(); planIn();
  }
  function unpick(id){
    var i=idx(id); if(i<0) return;
    picked.splice(i,1);
    var el=toothEl(id); if(el) el.setAttribute('aria-pressed','false');
    if(id==='gap'&&gapBtn) gapBtn.setAttribute('aria-pressed','false');
    render();
  }
  function clearAll(silent){
    picked=[];
    document.querySelectorAll('.t').forEach(function(x){ x.setAttribute('aria-pressed','false'); });
    if(gapBtn) gapBtn.setAttribute('aria-pressed','false');
    if(card) card.removeAttribute('data-on');
    if(cBody) cBody.setAttribute('aria-hidden','true');
    render();
    if(!silent){ try{ localStorage.removeItem(KEY); }catch(_){} }
  }

  /* ---- the page remembers ---- */
  var saveT=0;
  function save(){
    if(docMode) return;
    clearTimeout(saveT);
    saveT=setTimeout(function(){
      try{
        var f={};
        ['name','tel','note'].forEach(function(k){ var e=document.getElementById('i-'+k); if(e) f[k]=e.value; });
        localStorage.setItem(KEY,JSON.stringify({t:picked.map(function(p){return p.id;}),f:f,ts:Date.now()}));
      }catch(_){}
    },180);
  }
  function restore(){
    var o=null;
    try{ var raw=localStorage.getItem(KEY); if(raw) o=JSON.parse(raw); }catch(_){ return 0; }
    if(!o) return 0;
    var n=0;
    (o.t||[]).forEach(function(id){
      if(id==='gap'){ if(gapBtn){ gapBtn.setAttribute('aria-pressed','true'); } picked.push({id:'gap',label:'سن مفقود',key:'g'}); n++; return; }
      var el=toothEl(id);
      if(el){ el.setAttribute('aria-pressed','true'); picked.push({id:id,label:id,key:el.getAttribute('data-key')}); n++; }
    });
    if(o.f){ ['name','tel','note'].forEach(function(k){ var e=document.getElementById('i-'+k); if(e&&o.f[k]) e.value=o.f[k]; }); }
    return n;
  }
  function backToast(n){
    if(!n) return;
    var t=document.createElement('div'); t.className='back'; t.setAttribute('role','status');
    var s=document.createElement('span');
    s.textContent='رجّعت اختيارك من آخر مرة ('+n+(n===1?' سن':' أسنان')+') والبيانات اللي كتبتها.';
    var ok=document.createElement('button'); ok.type='button'; ok.className='back-ok'; ok.textContent='تمام';
    var cl=document.createElement('button'); cl.type='button'; cl.className='back-cl'; cl.textContent='امسح المحفوظ';
    t.appendChild(s); t.appendChild(ok); t.appendChild(cl);
    document.body.appendChild(t);
    requestAnimationFrame(function(){ t.setAttribute('data-in',''); });
    function hide(){ t.removeAttribute('data-in'); setTimeout(function(){ t.remove(); },400); }
    ok.addEventListener('click',hide);
    cl.addEventListener('click',function(){
      try{ localStorage.removeItem(KEY); }catch(_){}
      clearAll(true);
      ['name','tel','note'].forEach(function(k){ var e=document.getElementById('i-'+k); if(e) e.value=''; });
      hide();
    });
    setTimeout(hide,11000);
  }

  /* ---- one motion grammar: the same spring everywhere ---- */
  function springTo(set,from,to,done){
    var x=from, v=0, last=performance.now(), raf=0;
    function step(now){
      var dt=Math.min(0.05,(now-last)/1000); last=now;
      var a=-SPR.k*(x-to)-SPR.c*v;
      v+=a*dt; x+=v*dt;
      if(Math.abs(x-to)<0.4&&Math.abs(v)<3){ set(to); raf=0; if(done) done(); return; }
      set(x);
      raf=requestAnimationFrame(step);
    }
    if(raf) cancelAnimationFrame(raf);
    raf=requestAnimationFrame(step);
    return function(){ if(raf){ cancelAnimationFrame(raf); raf=0; } };
  }
  function planIn(){
    if(!planEl) return;
    var li=planEl.querySelectorAll('.plan-list li:not(.pl-empty)');
    if(!li.length) return;
    var lastLi=li[li.length-1];
    springTo(function(v){ lastLi.style.transform='translateX('+v.toFixed(1)+'px)'; },14,0);
  }

  var teeth=[].slice.call(document.querySelectorAll('.t'));
  teeth.forEach(function(t,i){
    t.addEventListener('click',function(e){
      if(t.dataset.dragged){ delete t.dataset.dragged; return; }
      toggle(t.getAttribute('data-label'),t.getAttribute('data-label'),t.getAttribute('data-key'),t);
    });
    t.addEventListener('keydown',function(e){
      if(e.key==='Enter'||e.key===' '){ e.preventDefault(); toggle(t.getAttribute('data-label'),t.getAttribute('data-label'),t.getAttribute('data-key'),t); }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        var n=(i+(e.key==='ArrowLeft'?1:-1)+teeth.length)%teeth.length;
        teeth[n].focus();
      }
    });
  });
  if(gapBtn){ gapBtn.addEventListener('click',function(){ toggle('gap','سن مفقود','g',gapBtn); }); }
  if(plClear){ plClear.addEventListener('click',function(){ clearAll(); }); }
  var plClear2=document.getElementById('pl-clear2');
  if(plClear2){ plClear2.addEventListener('click',function(){
    try{ localStorage.removeItem(KEY); }catch(_){}
    clearAll(true);
    ['name','tel','note'].forEach(function(k){ var e=document.getElementById('i-'+k); if(e) e.value=''; });
  }); }

  /* ---- physical feel: drag with rubber-band, momentum and rebound ---- */
  var box=document.querySelector('[data-drag]');
  if(box&&!reduced&&!off('touch')){
    var g=document.getElementById('archg'), dragging=false, sx0=0, moved=0, pid=null, captured=false;
    var rot=0, rotV=0, rafR=0, lastX=0, lastT=0, LIM=9;
    function apply(){ if(g) g.setAttribute('transform','rotate('+rot.toFixed(2)+' 260 150)'); }
    function rubber(r){
      var s=r<0?-1:1, a=Math.abs(r);
      if(a<=LIM) return r;
      return s*(LIM+(a-LIM)*0.34);
    }
    function settle(rest){
      if(rafR) cancelAnimationFrame(rafR);
      var last=performance.now();
      function step(now){
        var dt=Math.min(0.05,(now-last)/1000); last=now;
        var a=-SPR.k*(rot-rest)-SPR.c*rotV;
        rotV+=a*dt; rot+=rotV*dt;
        if(Math.abs(rot-rest)<0.04&&Math.abs(rotV)<0.5){ rot=rest; rotV=0; apply(); rafR=0; return; }
        apply(); rafR=requestAnimationFrame(step);
      }
      rafR=requestAnimationFrame(step);
    }
    box.addEventListener('pointerdown',function(e){
      if(e.target.closest('a')) return;
      if(rafR){ cancelAnimationFrame(rafR); rafR=0; }
      dragging=true; sx0=e.clientX; lastX=e.clientX; lastT=performance.now(); moved=0; rotV=0; pid=e.pointerId; captured=false;
    });
    box.addEventListener('pointermove',function(e){
      if(!dragging) return;
      moved=e.clientX-sx0;
      if(!captured && Math.abs(moved)>7){ try{box.setPointerCapture(pid);captured=true;}catch(_){} }
      if(!captured) return;
      var now=performance.now(), dt=Math.max(8,now-lastT);
      var raw=moved*0.09;
      var next=rubber(raw);
      rotV=(next-rot)/dt*1000*0.55;
      rot=next; lastX=e.clientX; lastT=now;
      apply();
      if(Math.abs(moved)>7){ box.dataset.moved='1'; }
    },{passive:true});
    function end(){
      if(!dragging) return;
      dragging=false;
      if(Math.abs(moved)>7){
        teeth.forEach(function(x){ x.dataset.dragged='1'; });
        setTimeout(function(){ teeth.forEach(function(x){ delete x.dataset.dragged; }); },420);
      }
      rotV=Math.max(-260,Math.min(260,rotV));
      settle(0);
      setTimeout(function(){ delete box.dataset.moved; },60);
    }
    box.addEventListener('pointerup',end); box.addEventListener('pointercancel',end);
    box.addEventListener('pointerleave',function(){ if(dragging) end(); });
  }

  /* long-press peek (touch) */
  if(!off('touch')){
    var peek=document.createElement('div');
    peek.className='peek'; peek.setAttribute('aria-hidden','true');
    peek.style.cssText='position:fixed;z-index:70;pointer-events:none;background:#10140F;color:#F5F1E8;font-size:11.5px;padding:6px 10px;border-radius:3px;opacity:0;transform:translate(-50%,-140%) scale(.94);transition:opacity var(--t-2),transform var(--t-2);white-space:nowrap;font-weight:700;letter-spacing:.02em';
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

  /* ---------- 9. the plan becomes a link, and the doctor opens it ---------- */
  var plLabel=document.getElementById('pl-label'), plCopy=document.getElementById('pl-copy'),
      docbar=document.getElementById('docbar'), dbSum=document.getElementById('db-sum');
  var docMode=false;

  function toothIndex(id){
    var ts=document.querySelectorAll('.t');
    for(var i=0;i<ts.length;i++){ if(ts[i].getAttribute('data-label')===id) return i; }
    return -1;
  }
  function encodeLink(){
    var parts=[];
    picked.forEach(function(p){
      if(p.id==='gap') parts.push('g');
      else { var i=toothIndex(p.id); if(i>-1) parts.push(String(i)); }
    });
    return location.origin+location.pathname+'?d='+parts.join('.');
  }
  function parseLink(){
    var q=null;
    try{ q=new URLSearchParams(location.search).get('d'); }catch(_){ return null; }
    if(!q) return null;
    var out=[], ts=document.querySelectorAll('.t');
    q.split(/[.\-,_]/).forEach(function(tok){
      if(tok==='g'||tok==='G'){ out.push({id:'gap',label:'سن مفقود',key:'g'}); return; }
      var i=parseInt(tok,10);
      if(!isNaN(i)&&ts[i]){ var el=ts[i];
        out.push({id:el.getAttribute('data-label'),label:el.getAttribute('data-label'),key:el.getAttribute('data-key')}); }
    });
    return out.length?out:null;
  }
  function docSummary(){
    if(!picked.length) return 'الرابط مفيهوش أسنان.';
    return picked.map(function(p){ return p.label+' — '+svcOf(p.key); }).join(' · ');
  }
  function applyDoc(list){
    docMode=true;
    d.setAttribute('data-doc','1');
    list.forEach(function(p){
      if(idx(p.id)>-1) return;
      picked.push(p);
      if(p.id==='gap'){ if(gapBtn) gapBtn.setAttribute('aria-pressed','true'); }
      else { var el=toothEl(p.id); if(el) el.setAttribute('aria-pressed','true'); }
    });
    if(docbar) docbar.hidden=false;
    if(plLabel) plLabel.textContent='أسنان في خطة المريض';
    var hero=document.querySelector('.hero');
    if(planEl&&hero&&hero.parentNode) hero.parentNode.insertBefore(planEl,hero);
  }
  if(plCopy){
    plCopy.addEventListener('click',function(){
      var link=encodeLink();
      function done(){
        plCopy.setAttribute('data-copied',''); plCopy.textContent='اتنسخ ✓';
        setTimeout(function(){ plCopy.removeAttribute('data-copied'); plCopy.textContent='انسخ رابط الخطة'; },2400);
      }
      if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(link).then(done,function(){ done(); }); }
      else { try{ var t=document.createElement('textarea'); t.value=link; t.style.position='fixed'; t.style.opacity='0';
        document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done(); }catch(_){ done(); } }
    });
  }

  /* ---------- 10. the whole page answers the choice ---------- */
  var svcLis=[].slice.call(document.querySelectorAll('#svc li')),
      creds=[].slice.call(document.querySelectorAll('.doc li[data-cred]')),
      faqItems=[].slice.call(document.querySelectorAll('#faq-list details')),
      bandEl=document.getElementById('bandimg'),
      bandCap=document.getElementById('bandcap'),
      bandCredit=document.getElementById('bandcredit');
  var BANDS={
    v:{src:'assets/img/op-smile.webp',cap:'فينير وتصميم ابتسامة بتقنيات رقمية.',credit:'الصورة من Pexels · Faisal Ghaffar · ترخيص حر'},
    g:{src:'assets/img/op-clinic.webp',cap:'زراعة رقمية وتخطيط جراحي بتقنيات رقمية.',credit:'الصورة من Pexels · Daniel Frank · ترخيص حر'},
    f:{src:'assets/img/op.webp',cap:'حشوات تجميلية بتتختار بحسب الحالة بعد الكشف.',credit:'الصورة من Pexels · Busenur Demirkan · ترخيص حر'},
    e:{src:'assets/img/op.webp',cap:'علاج جذور وحشو عصب، من خدمات المركز المنشورة.',credit:'الصورة من Pexels · Busenur Demirkan · ترخيص حر'}
  };
  function focusKeys(){
    var ks=[];
    picked.forEach(function(p){ if(p.key&&ks.indexOf(p.key)<0) ks.push(p.key); });
    return ks;
  }
  function applyFocus(){
    var ks=focusKeys(), mainK=ks[0]||'';
    for(var i=0;i<svcLis.length;i++){
      var li=svcLis[i], k=li.getAttribute('data-k'), at=ks.indexOf(k);
      li.style.order = at>-1 ? String(at) : String(20+i);
      if(at>-1) li.setAttribute('data-on',''); else li.removeAttribute('data-on');
    }
    for(var j=0;j<creds.length;j++){
      var cl=creds[j], c=cl.getAttribute('data-cred');
      var lit = (c==='implant' && ks.indexOf('g')>-1) || (c==='digital' && (ks.indexOf('g')>-1 || ks.indexOf('v')>-1));
      if(lit) cl.setAttribute('data-lit',''); else cl.removeAttribute('data-lit');
    }
    for(var f=0;f<faqItems.length;f++){
      var dt=faqItems[f], fk=dt.getAttribute('data-k');
      if(fk && fk===mainK){ dt.setAttribute('data-on',''); dt.open=true; }
      else { dt.removeAttribute('data-on'); dt.open=false; }
    }
    if(bandEl){
      var B=BANDS[mainK]||null;
      if(B){
        if(bandEl.getAttribute('src')!==B.src) bandEl.src=B.src;
        if(bandCap) bandCap.textContent=B.cap;
        if(bandCredit) bandCredit.textContent=B.credit;
      } else {
        if(bandEl.getAttribute('src')!=='assets/img/op.webp') bandEl.src='assets/img/op.webp';
        if(bandCap) bandCap.textContent='زراعة رقمية وتخطيط جراحي بتقنيات رقمية.';
        if(bandCredit) bandCredit.textContent='زي ما هو منشور على موقع المركز · الصورة من Pexels بترخيص حر';
      }
    }
  }

  /* ---------- 11. the page knows what is in front of it ---------- */
  function detectEnv(){
    var envEl=document.getElementById('env');
    var net=navigator.connection||navigator.mozConnection||null;
    var et=(net&&net.effectiveType)?String(net.effectiveType):'';
    var save=!!(net&&net.saveData);
    var slow=save||/slow-2g|(^|-)2g/.test(et);
    if(slow){ d.setAttribute('data-net','slow');
      if(bandEl){ bandEl.removeAttribute('src'); bandEl.setAttribute('data-dropped','1'); } }
    var lang=(navigator.language||'ar').toLowerCase();
    if(lang.indexOf('ar')!==0) d.setAttribute('data-lang','en');
    var rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(envEl){
      var bits=[fine?'مؤشر دقيق':'لمس'];
      bits.push(slow?('شبكة بطيئة'+(et?(' ('+et+')'):'')+(save?' · توفير بيانات':'')):'شبكة سريعة'+(et?(' ('+et+')'):''));
      bits.push(rm?'حركة مخفّفة':'حركة عادية');
      bits.push(lang.indexOf('ar')===0?'العربية':'English');
      envEl.innerHTML='الصفحة قرأت جهازك: <b>'+bits.join('</b> · <b>')+'</b>، وبدأت من اللي يناسبه.';
    }
    return {slow:slow,rm:rm};
  }

  /* boot: what was chosen last time comes back */
  detectEnv();
  var fromLink=parseLink();
  if(fromLink) applyDoc(fromLink);
  var restoredN=fromLink?0:restore();
  render();
  if(restoredN) setTimeout(function(){ backToast(restoredN); },700);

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
      el.addEventListener('input',function(){ bad(pair[1],false); save(); });
    });
    ['i-name','i-tel','i-note','i-svc'].forEach(function(id){
      var el=document.getElementById(id); if(el) el.addEventListener('change',function(){ save(); if(picked.length) render(); });
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var nv=name.value.trim(), tv=tel.value.replace(/[\s\-()]/g,'');
      var okName=nv.length>=2, okTel=/^01[0125]\d{8}$/.test(tv);
      bad('f-name',!okName); bad('f-tel',!okTel);
      if(!okName){ name.focus(); return; }
      if(!okTel){ tel.focus(); return; }
      var msg=buildMsg();
      var url=WA+encodeURIComponent(msg);
      bsend.setAttribute('data-state','load'); bsend.setAttribute('aria-busy','true'); bsend.disabled=true;
      setTimeout(function(){
        try{ window.open(url,'_blank','noopener'); }catch(_){}
        bsend.setAttribute('data-state','done'); bsend.removeAttribute('aria-busy'); bsend.disabled=false;
        bsend.textContent='اتجهّزت ✓';
        done.setAttribute('data-show',''); dlink.href=url;
        setTimeout(function(){ bsend.removeAttribute('data-state'); bsend.textContent='افتح واتساب بالطلب'; },3200);
      },160);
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
