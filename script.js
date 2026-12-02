// =====================================================
// كل إعدادات الموقع (رقم الواتساب، الأسعار، الخدمات،
// العنوان، المواعيد) بتتغير من لوحة التحكم admin.html.
// بيتم تحميلها هنا من طبقة البيانات settings.js.
// =====================================================
const S = SalonData.load();
const WA = S.wa;

// عرض المحتوى من الإعدادات (لو صاحب الصالون غيّر حاجة من اللوحة بتظهر هنا)
const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
(function renderSettings(){
  const set=(id,v)=>{const el=document.getElementById(id);if(el&&v!=null)el.textContent=v};
  // ألوان الموقع (من اللوحة)
  (function theme(){
    const t=S.theme||{},hex=/^#[0-9a-f]{6}$/i,d=SalonData.DEFAULTS.theme;
    const plum=hex.test(t.plum)?t.plum:d.plum,gold=hex.test(t.gold)?t.gold:d.gold,rose=hex.test(t.rose)?t.rose:d.rose;
    if(plum===d.plum&&gold===d.gold&&rose===d.rose)return;
    const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
    const mix=(a,b,k)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*k).toString(16).padStart(2,'0')).join('');
    const plum2=mix(plum,'#ffffff',.14),end=mix(plum,rose,.45),r=rgb(plum);
    const st=document.createElement('style');
    st.textContent=':root{--plum:'+plum+';--plum2:'+plum2+';--gold:'+gold+';--rose:'+rose+'}'+
      '.hero{background:linear-gradient(160deg,'+plum+' 0%,'+plum2+' 60%,'+end+' 100%)}'+
      '.nav.solid{background:rgba('+r.join(',')+',.94)}';
    document.head.appendChild(st);
  })();
  set('eyebrow',S.heroEyebrow);set('herosub',S.heroSub);set('booklead',S.bookLead);
  document.querySelectorAll('.logo').forEach(l=>{
    if(!l.firstChild)return;
    if(S.logoImg){const im=document.createElement('img');im.className='logo-img';im.alt=S.salonName||'';im.src=S.logoImg;l.replaceChild(im,l.firstChild)}
    else if(S.salonName)l.firstChild.textContent=S.salonName;
  });
  if(S.salonName)document.title=S.salonName+' | بيوتي سنتر';
  set('faddr',S.address);set('fhours',S.hours);
  const grid=document.getElementById('sgrid');
  if(grid)grid.innerHTML=S.services.map(x=>`<article class="card reveal"><div class="ic${x.img?' has-img':''}">${x.img?`<img src="${esc(x.img)}" alt="">`:esc(x.icon)}</div><h3>${esc(x.title)}</h3><p>${esc(x.desc)}</p></article>`).join('');
  const gal=document.getElementById('gal');
  if(gal&&Array.isArray(S.gallery))gal.querySelectorAll('.g').forEach((g,i)=>{
    const it=S.gallery[i];if(!it)return;
    const sp=g.querySelector('span');if(sp)sp.textContent=it.label||'';
    if(it.img){g.classList.add('has-img');const im=document.createElement('img');im.src=it.img;im.alt=it.label||'';im.loading='lazy';g.insertBefore(im,g.firstChild)}
  });
  const sel=document.getElementById('svc');
  if(sel)S.services.forEach(x=>{const o=document.createElement('option');o.textContent=x.title;sel.appendChild(o)});
  // العروض الشغالة النهاردة بس (اللي خلصت بتختفي لوحدها)
  const offs=SalonData.activeOffers(S),osec=document.getElementById('offers');
  if(osec&&offs.length){osec.hidden=false;document.getElementById('ogrid').innerHTML=offs.map(o=>`<article class="offer reveal">${o.badge?`<span class="obadge">${esc(o.badge)}</span>`:''}<h3>${esc(o.title)}</h3>${o.desc?`<p>${esc(o.desc)}</p>`:''}${o.to?`<small>ينتهي ${esc(SalonData.fmtDate(o.to))}</small>`:''}<a class="btn" href="#book">احجزي بالعرض</a></article>`).join('')}
  // آراء العميلات (المخفية مش بتظهر)
  const revs=(S.reviews||[]).filter(r=>!r.hidden&&r.text),slider=document.getElementById('slider'),dotsEl=document.getElementById('dots');
  if(slider&&dotsEl){
    if(!revs.length){const rs=document.getElementById('reviews');if(rs)rs.hidden=true;const nr=document.getElementById('navrev');if(nr)nr.hidden=true}
    else revs.forEach((r,i)=>{const q=document.createElement('blockquote');if(i===0)q.className='on';
      q.innerHTML='"'+esc(r.text)+'"<cite>'+esc(r.name)+' '+'★'.repeat(Math.max(1,Math.min(5,+r.stars||5)))+'</cite>';slider.insertBefore(q,dotsEl)});
  }
})();
const $=s=>document.querySelector(s);
const nav=$('#nav'),menu=$('#menu'),burger=$('#burger');
addEventListener('scroll',()=>nav.classList.toggle('solid',scrollY>40));
burger.onclick=()=>{menu.classList.toggle('open');burger.classList.toggle('x')};
menu.querySelectorAll('a').forEach(a=>a.onclick=()=>{menu.classList.remove('open');burger.classList.remove('x')});
// reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.reveal').forEach((el,i)=>{el.style.transitionDelay=(i%3)*.08+'s';io.observe(el)});
// counters
document.querySelectorAll('[data-n]').forEach(b=>{const n=+b.dataset.n;let c=0;const t=setInterval(()=>{c+=Math.ceil(n/60);if(c>=n){c=n;clearInterval(t)}b.textContent=c.toLocaleString('en')+(n>=1000?'+':'')},30)});
// prices
const P=S.prices;
function show(k){$('#plist').innerHTML=P[k].map(([n,p])=>`<li><span>${n}</span><b>${p} ج.م</b></li>`).join('')}
show('hair');
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');show(b.dataset.t)});
// slider
const qs=[...document.querySelectorAll('blockquote')],dots=$('#dots');let cur=0;
qs.forEach((_,i)=>{const d=document.createElement('i');d.onclick=()=>go(i);dots.appendChild(d)});
function go(i){cur=i;qs.forEach((q,j)=>q.classList.toggle('on',j==i));[...dots.children].forEach((d,j)=>d.classList.toggle('on',j==i))}
go(0);setInterval(()=>go((cur+1)%qs.length),4500);
// booking -> whatsapp
$('#date').min=SalonData.today();
function waUrl(name,svc,date){
 const d=date.split('-').reverse().join('/');
 const m=`أهلًا لوميير بيوتي سنتر 👋\nأنا ${name} وعايزة أحجز موعد.\nالخدمة: ${svc}\nالتاريخ: ${d}\nممكن تأكدوا لي الميعاد؟ شكرًا`;
 return `https://wa.me/${WA}?text=${encodeURIComponent(m)}`}
window.waUrl=waUrl;
document.querySelectorAll('a[href*="wa.me"]').forEach(a=>a.href=`https://wa.me/${WA}`);
// قفل أيام الأجازة / اكتمال العدد (من اللوحة)
const fmsg=$('#formmsg');
function checkDay(){const r=SalonData.dayStatus(S,$('#date').value);fmsg.hidden=r.ok;fmsg.textContent=r.ok?'':r.msg;return r.ok}
$('#date').addEventListener('change',checkDay);
$('#form').onsubmit=e=>{e.preventDefault();
 const n=$('#name'),s=$('#svc'),d=$('#date'),name=n.value.trim();
 if(!name){n.value='';n.focus();return}
 if(!s.value){s.focus();return}
 if(!d.value){d.focus();return}
 if(!checkDay()){d.focus();return}
 let ph=$('#phone').value.replace(/[^\d]/g,'');
 if(ph.startsWith('00'))ph=ph.slice(2);
 if(/^01\d{9}$/.test(ph))ph='2'+ph; // رقم مصري بدون كود الدولة
 SalonData.addBooking({name:name,svc:s.value,date:d.value,phone:ph,at:new Date().toISOString()});
 open(waUrl(name,s.value,d.value),'_blank')};
// 3D tilt service cards (mouse + touch, off with reduced motion)
(()=>{const rm=matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('#services .card').forEach(c=>{
 const t=document.createElement('div');t.className='ti';while(c.firstChild)t.appendChild(c.firstChild);c.appendChild(t);
 if(rm.matches)return;
 const max=12;
 const mv=e=>{const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  t.style.setProperty('--ry',((x-.5)*2*max).toFixed(1)+'deg');t.style.setProperty('--rx',((.5-y)*2*max).toFixed(1)+'deg');
  t.style.setProperty('--mx',(x*100)+'%');t.style.setProperty('--my',(y*100)+'%')};
 const on=e=>{t.classList.add('act');mv(e)};
 const off=()=>{t.classList.remove('act');t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg')};
 t.addEventListener('pointerenter',on);t.addEventListener('pointerdown',on);t.addEventListener('pointermove',mv);
 t.addEventListener('pointerleave',off);t.addEventListener('pointerup',()=>setTimeout(off,250));t.addEventListener('pointercancel',off);
});})();

// 3D hero scenes: each drawing is split into depth layers (with a little extrusion), tilted by mouse / finger drag
(()=>{
 const hero=document.querySelector('.hero'),bg=document.querySelector('.svc-bg');if(!hero||!bg)return;
 const rm=matchMedia('(prefers-reduced-motion: reduce)');
 const NS='http://www.w3.org/2000/svg',stages=[];
 document.querySelectorAll('.scene').forEach(sc=>{
  const svg=sc.querySelector('svg');if(!svg)return;
  const gs=[...svg.children].filter(n=>n.tagName.toLowerCase()==='g');if(!gs.length)return;
  const st=document.createElement('div');st.className='stage';
  const n=gs.length;
  gs.forEach((g,i)=>{
   const depth=(i-(n-1)/2); // -1.5 .. 1.5
   for(let k=0;k>=0;k--){
    const s=document.createElementNS(NS,'svg');
    s.setAttribute('viewBox',svg.getAttribute('viewBox'));s.setAttribute('fill','none');
    s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
    s.setAttribute('class','lay'+(k?' back':''));
    s.style.setProperty('--z',(depth*1+k*-0.12).toFixed(3));
    if(k)s.style.setProperty('--o',.35);
    s.appendChild(k?g.cloneNode(true):g);
    st.appendChild(s);
   }
  });
  svg.remove();sc.appendChild(st);stages.push(st);
 });
 if(rm.matches||!stages.length)return;
 let tx=0,ty=0,cx=0,cy=0,drag=false,vis=true,last=performance.now();
 const set=e=>{const r=hero.getBoundingClientRect();
  tx=((e.clientX-r.left)/r.width-.5)*2;ty=((e.clientY-r.top)/r.height-.5)*2;};
 hero.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||drag){set(e);idle=0}});
 hero.addEventListener('pointerdown',e=>{drag=true;set(e)});
 const end=()=>{drag=false};
 addEventListener('pointerup',end);addEventListener('pointercancel',end);
 hero.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){tx=0;ty=0}});
 new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(hero);
 let idle=1,t0=0,lastTr='';
 (function loop(t){requestAnimationFrame(loop);if(!vis||document.hidden)return;
  // gentle automatic sway when nobody is touching, so the depth is visible
  let ax=tx,ay=ty;
  if(!drag&&Math.abs(tx)<.01&&Math.abs(ty)<.01){ax=Math.sin(t/1800)*.55;ay=Math.cos(t/2300)*.3}
  cx+=(ax-cx)*.08;cy+=(ay-cy)*.08;
  const tr='rotateX('+(-cy*16).toFixed(2)+'deg) rotateY('+(cx*22).toFixed(2)+'deg)';
  if(tr!==lastTr){lastTr=tr;for(let i=0;i<stages.length;i++)stages[i].style.transform=tr}
 })(performance.now());
})();
