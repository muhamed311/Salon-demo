// =====================================================
//  لوحة التحكم
// -----------------------------------------------------
//  النسخة التجريبية: كلمة السر الافتراضية lumiere123 (وتتغير
//  من تبويب "الأمان"). كل ده محفوظ على الجهاز نفسه، فهو للعرض
//  مش حماية حقيقية. في النسخة المدفوعة مع سيرفر، الدخول بحساب
//  وكلمة سر محميين على السيرفر.
// =====================================================
const AUTH_KEY = 'salon_admin_ok';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const loginEl = $('#login'), panelEl = $('#panel');
let S = SalonData.load(); // نسخة شغالة من الإعدادات
let dirty = false, curTab = 'hair', bFilter = 'all';

function markDirty() { dirty = true; $('#dirty').hidden = false; $('#saved').hidden = true; }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 6000); }
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

// ---------- الدخول ----------
function showPanel() { document.body.classList.add('in-panel'); loginEl.hidden = true; panelEl.hidden = false; renderAll(); }
if (!SalonData.isDefaultPass()) $('#demohint').hidden = true;

$('#loginform').onsubmit = async e => {
  e.preventDefault();
  if (await SalonData.checkPassword($('#pass').value)) {
    sessionStorage.setItem(AUTH_KEY, '1');
    showPanel();
  } else {
    $('#err').hidden = false;
    $('#pass').value = ''; $('#pass').focus();
  }
};
$('#logout').onclick = () => { if (dirty && !confirm('فيه تعديلات متحفظتش. تخرجي من غير حفظ؟')) return; dirty = false; sessionStorage.removeItem(AUTH_KEY); location.reload(); };

// ---------- التبويبات ----------
function openTab(k) {
  $$('#tabsbar button').forEach(b => b.classList.toggle('on', b.dataset.tab === k));
  $$('.tabpane').forEach(p => p.hidden = p.dataset.pane !== k);
  if (k === 'bookings') renderBookings();
  if (k === 'stats') renderStats();
}
$('#tabsbar').onclick = e => { const b = e.target.closest('button'); if (b) openTab(b.dataset.tab); };

// ---------- معلومات عامة ----------
function renderGeneral() {
  ['salonName','wa','address','hours','heroEyebrow','heroSub','bookLead'].forEach(k => { $('#f-' + k).value = S[k] ?? ''; });
}

// ---------- صور: ضغط قبل التخزين ----------
// بيصغّر الصورة ويحولها JPEG (أو PNG للوجو) عشان تستحمل مساحة المتصفح
function compressImage(file, o) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('الملف ده مش صورة.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('مقدرتش أفتح الصورة. جرّبي صورة تانية (JPG أو PNG).')); };
    img.onload = () => {
      URL.revokeObjectURL(url);
      let max = o.max, q = o.q, out = '';
      for (let i = 0; i < 6; i++) {
        const sc = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        const ctx = c.getContext('2d');
        if (!o.png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        out = o.png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', q);
        if (out.length <= o.limit) return resolve(out);
        max = Math.round(max * .8); q = Math.max(.45, q - .08);
      }
      reject(new Error('الصورة كبيرة قوي حتى بعد التصغير. جرّبي صورة أبسط.'));
    };
    img.src = url;
  });
}
const IMG = { gallery: { max: 900, q: .8, limit: 160000 }, svc: { max: 360, q: .8, limit: 40000 }, logo: { max: 320, q: .85, limit: 70000, png: true } };
async function takeImage(file, kind, apply) {
  try {
    const data = await compressImage(file, IMG[kind]);
    apply(data); markDirty();
    const u = SalonData.usage();
    if (u.pct >= 85) toast('المساحة المتاحة قربت تخلص (' + u.pct + '%). متحمّليش صور كتير أكتر من كده.');
  } catch (err) { toast(err.message); }
}

// ---------- الخدمات ----------
function renderServices() {
  $('#svcrows').innerHTML = S.services.map((x, i) => `
    <div class="row svc" data-list="services" data-i="${i}">
      <label class="thumb" title="رفع صورة">${x.img ? `<img src="${esc(x.img)}" alt="">` : '<span>📷</span>'}<input type="file" accept="image/*" data-up="svc" hidden></label>
      <input value="${esc(x.icon)}" data-f="icon" title="أيقونة (إيموجي)">
      <input value="${esc(x.title)}" data-f="title" placeholder="اسم الخدمة">
      <button class="del" data-del="${i}" title="حذف">✕</button>
      <input class="desc" value="${esc(x.desc)}" data-f="desc" placeholder="وصف قصير">
      ${x.img ? `<button class="mini" data-rmimg="svc" data-i="${i}">شيل الصورة</button>` : ''}
    </div>`).join('');
}

// ---------- الأسعار ----------
function renderPrices() {
  $$('#ptabs button').forEach(b => b.classList.toggle('on', b.dataset.k === curTab));
  $('#pricerows').innerHTML = (S.prices[curTab] || []).map((r, i) => `
    <div class="row price" data-i="${i}">
      <input value="${esc(r[0])}" data-f="name" placeholder="اسم البند">
      <input value="${esc(r[1])}" data-f="price" type="number" min="0" dir="ltr" placeholder="السعر">
      <button class="del" data-del="${i}" title="حذف">✕</button>
    </div>`).join('');
}

// ---------- الجاليري ----------
function renderGallery() {
  $('#galfields').innerHTML = S.gallery.map((g, i) => `
    <div class="gitem" data-list="gallery" data-i="${i}">
      <label class="gthumb">${g.img ? `<img src="${esc(g.img)}" alt="">` : '<span>📷<br>ارفعي صورة</span>'}<input type="file" accept="image/*" data-up="gallery" hidden></label>
      <input value="${esc(g.label)}" data-f="label" placeholder="اسم الصورة">
      ${g.img ? `<button class="mini" data-rmimg="gallery" data-i="${i}">شيل الصورة</button>` : ''}
    </div>`).join('');
}

// ---------- العروض ----------
const OSTATE = { active: ['شغال دلوقتي', 'ok'], soon: ['لسه ما بدأش', 'wait'], expired: ['خلص', 'off'] };
function renderOffers() {
  $('#offerrows').innerHTML = S.offers.length ? S.offers.map((o, i) => {
    const st = OSTATE[SalonData.offerState(o)];
    return `<div class="orow" data-list="offers" data-i="${i}">
      <div class="ohead"><span class="badge ${st[1]}">${st[0]}</span><button class="del" data-del="${i}" title="حذف">✕</button></div>
      <input value="${esc(o.title)}" data-f="title" placeholder="عنوان العرض (مثال: خصم العروسة)">
      <input value="${esc(o.badge)}" data-f="badge" placeholder="الشارة (مثال: خصم 20%)">
      <input value="${esc(o.desc)}" data-f="desc" placeholder="تفاصيل قصيرة">
      <div class="two"><label>من<input type="date" value="${esc(o.from)}" data-f="from"></label><label>إلى (آخر يوم)<input type="date" value="${esc(o.to)}" data-f="to"></label></div>
    </div>`;
  }).join('') : '<p class="empty">مفيش عروض لسه.</p>';
}

// ---------- المواعيد ----------
function renderAvail() {
  const a = S.avail;
  $('#daychips').innerHTML = SalonData.DAYS.map((d, i) => `<button data-day="${i}" class="${a.closedDays.includes(i) ? 'on closed' : ''}">${d}${a.closedDays.includes(i) ? ' (أجازة)' : ''}</button>`).join('');
  const dates = [...a.closedDates].sort();
  $('#closedlist').innerHTML = dates.length ? dates.map(d => `<span class="chip">${SalonData.fmtDate(d)} <button data-rmdate="${d}" title="شيل">✕</button></span>`).join('') : '<span class="muted small">مفيش تواريخ مقفولة.</span>';
  $('#f-max').value = a.maxPerDay || 0;
}

// ---------- الحجوزات ----------
const ST = { new: ['جديد', 'wait'], confirmed: ['متأكد', 'ok'], cancelled: ['اتلغى', 'off'] };
function waLink(phone, text) { return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text); }
function replyText(b) {
  const nm = b.name, d = SalonData.fmtDate(b.date), sn = S.salonName || 'الصالون';
  if (b.status === 'confirmed') return `أهلًا ${nm} 🌸\nحجزك في ${sn} اتأكد.\nالخدمة: ${b.svc}\nالتاريخ: ${d}\nمستنينك، ولو حابة تغيري الميعاد قوليلنا.`;
  if (b.status === 'cancelled') return `أهلًا ${nm}،\nحجزك ${b.svc} يوم ${d} اتلغى. لو حابة نحجزلك ميعاد تاني قوليلنا ونرتبه معاكِ 🌸`;
  return `أهلًا ${nm} 🌸\nوصلنا طلب حجزك ${b.svc} يوم ${d}. هنأكد معاكِ الميعاد في أقرب وقت.`;
}
function renderBookings() {
  const all = SalonData.bookings();
  const nc = all.filter(b => b.status === 'new').length;
  $('#newcount').hidden = !nc; $('#newcount').textContent = nc;
  const list = all.filter(b => bFilter === 'all' || b.status === bFilter);
  $$('#bfilter button').forEach(b => b.classList.toggle('on', b.dataset.f === bFilter));
  $('#bookings').innerHTML = list.length ? list.map(b => `
    <li class="bk ${b.status}" data-id="${esc(b.id)}">
      <div class="bk-top"><b>${esc(b.name)}</b><span class="badge ${ST[b.status][1]}">${ST[b.status][0]}</span></div>
      <div class="bk-info"><span>${esc(b.svc)}</span><span dir="ltr">${esc(SalonData.fmtDate(b.date))}</span>${b.phone ? `<span dir="ltr">+${esc(b.phone)}</span>` : '<span class="muted">مفيش رقم</span>'}</div>
      <div class="bk-actions">
        <select data-status>${Object.keys(ST).map(k => `<option value="${k}" ${b.status === k ? 'selected' : ''}>${ST[k][0]}</option>`).join('')}</select>
        ${b.phone ? `<a class="btn wa" target="_blank" rel="noopener" href="${esc(waLink(b.phone, replyText(b)))}">رد على واتساب</a>` : ''}
        <button class="del" data-delbk title="حذف الحجز">✕</button>
      </div>
    </li>`).join('') : '<li class="empty">لا توجد حجوزات هنا بعد.</li>';
}
$('#bfilter').onclick = e => { const b = e.target.closest('button'); if (b) { bFilter = b.dataset.f; renderBookings(); } };
$('#bookings').addEventListener('change', e => {
  if (!e.target.matches('[data-status]')) return;
  const id = e.target.closest('li').dataset.id;
  if (!SalonData.updateBooking(id, { status: e.target.value })) toast('مقدرتش أحفظ الحالة، المساحة ممتلئة.');
  renderBookings();
});
$('#bookings').addEventListener('click', e => {
  if (!e.target.matches('[data-delbk]')) return;
  if (!confirm('تمسحي الحجز ده؟')) return;
  SalonData.removeBooking(e.target.closest('li').dataset.id); renderBookings();
});

// ---------- إحصائيات ----------
function renderStats() {
  const all = SalonData.bookings(), live = all.filter(b => b.status !== 'cancelled');
  const cnt = s => all.filter(b => b.status === s).length;
  const ym = SalonData.today().slice(0, 7);
  const bySvc = {}; live.forEach(b => bySvc[b.svc] = (bySvc[b.svc] || 0) + 1);
  const rows = Object.entries(bySvc).sort((a, b) => b[1] - a[1]);
  const top = rows[0];
  $('#statgrid').innerHTML = [
    ['إجمالي الحجوزات', all.length], ['جديد', cnt('new')], ['متأكد', cnt('confirmed')], ['اتلغى', cnt('cancelled')],
    ['الشهر ده', all.filter(b => (b.date || '').slice(0, 7) === ym).length], ['أكتر خدمة طلبًا', top ? top[0] : '—']
  ].map(([l, v]) => `<div class="stat"><b>${esc(v)}</b><span>${l}</span></div>`).join('');
  const max = rows.length ? rows[0][1] : 1;
  $('#svcbars').innerHTML = rows.length ? rows.map(([n, c]) => `<div class="bar"><span>${esc(n)}</span><i style="--w:${Math.round(c / max * 100)}%"></i><em>${c}</em></div>`).join('') : '<p class="empty">لسه مفيش حجوزات تتحسب.</p>';
}

function renderAll() { renderGeneral(); renderServices(); renderPrices(); renderGallery(); renderOffers(); renderAvail(); renderBookings(); }

// ---------- التعديل (كتابة) ----------
function listItem(t) {
  const row = t.closest('[data-list]');
  return row ? [row.dataset.list, +row.dataset.i, row] : null;
}
panelEl.addEventListener('input', e => {
  const t = e.target;
  if (t.type === 'file' || t.closest('#passform') || t.id === 'closedate') return;
  if (t.id.startsWith('f-') && t.id !== 'f-max') { S[t.id.slice(2)] = t.value; markDirty(); return; }
  if (t.id === 'f-max') { S.avail.maxPerDay = Math.max(0, +t.value || 0); markDirty(); return; }
  const row = t.closest('.row');
  if (row && row.classList.contains('price')) {
    const arr = S.prices[curTab];
    arr[+row.dataset.i][t.dataset.f === 'name' ? 0 : 1] = t.dataset.f === 'price' ? (+t.value || 0) : t.value;
    markDirty(); return;
  }
  const li = listItem(t);
  if (li && t.dataset.f) {
    S[li[0]][li[1]][t.dataset.f] = t.type === 'checkbox' ? t.checked : (t.dataset.f === 'stars' ? +t.value : t.value);
    markDirty();
    if (li[0] === 'offers' && (t.dataset.f === 'from' || t.dataset.f === 'to')) {
      const b = li[2].querySelector('.badge'), st = OSTATE[SalonData.offerState(S.offers[li[1]])]; b.textContent = st[0]; b.className = 'badge ' + st[1];
    }
  }
});
panelEl.addEventListener('change', e => {
  const t = e.target;
  if (t.type === 'file' && t.files[0]) {
    const f = t.files[0]; t.value = '';
    { const li = listItem(t), k = t.dataset.up; takeImage(f, k, d => { S[li[0]][li[1]].img = d; k === 'svc' ? renderServices() : renderGallery(); }); }
  }
});

panelEl.addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.rmimg) { const i = +t.dataset.i, k = t.dataset.rmimg; S[k === 'svc' ? 'services' : 'gallery'][i].img = ''; markDirty(); k === 'svc' ? renderServices() : renderGallery(); return; }
  if (t.dataset.day != null) { const d = +t.dataset.day, a = S.avail.closedDays; a.includes(d) ? a.splice(a.indexOf(d), 1) : a.push(d); markDirty(); renderAvail(); return; }
  if (t.dataset.rmdate) { S.avail.closedDates = S.avail.closedDates.filter(x => x !== t.dataset.rmdate); markDirty(); renderAvail(); return; }
  if (t.dataset.del == null) return;
  const d = +t.dataset.del, li = listItem(t);
  if (li) { S[li[0]].splice(d, 1); markDirty(); ({ services: renderServices, offers: renderOffers })[li[0]]?.(); }
  else if (t.closest('.row.price')) { S.prices[curTab].splice(d, 1); markDirty(); renderPrices(); }
});

$('#addsvc').onclick = () => { S.services.push({ icon: '✨', title: '', desc: '', img: '' }); markDirty(); renderServices(); };
$('#addprice').onclick = () => { S.prices[curTab].push(['', 0]); markDirty(); renderPrices(); };
$('#addoffer').onclick = () => { S.offers.push({ title: '', badge: '', desc: '', from: SalonData.today(), to: '' }); markDirty(); renderOffers(); };
$('#addclosed').onclick = () => {
  const v = $('#closedate').value;
  if (!v) { toast('اختاري التاريخ الأول.'); return; }
  if (!S.avail.closedDates.includes(v)) S.avail.closedDates.push(v);
  $('#closedate').value = ''; markDirty(); renderAvail();
};
$$('#ptabs button').forEach(b => b.onclick = () => { curTab = b.dataset.k; renderPrices(); });

// ---------- تغيير كلمة السر (بيتحفظ فورًا) ----------
$('#passform').onsubmit = async e => {
  e.preventDefault();
  const m = $('#p-msg'), say = (t, ok) => { m.hidden = false; m.textContent = t; m.style.color = ok ? '#8be0b0' : ''; };
  if (!(await SalonData.checkPassword($('#p-old').value))) return say('كلمة السر الحالية غلط.');
  const n = $('#p-new').value;
  if (n.length < 6) return say('كلمة السر الجديدة لازم تكون 6 حروف أو أكتر.');
  if (n !== $('#p-new2').value) return say('التأكيد مش مطابق لكلمة السر الجديدة.');
  if (!(await SalonData.setPassword(n))) return say('مقدرتش أحفظ كلمة السر، المساحة ممتلئة.');
  $('#passform').reset(); say('اتغيرت كلمة السر ✓ استخدميها في المرة الجاية.', true);
  $('#demohint').hidden = true;
};

// ---------- الحفظ ----------
$('#save').onclick = () => {
  S.wa = (S.wa || '').replace(/[^\d]/g, ''); // أرقام فقط
  S.avail.closedDates = [...new Set(S.avail.closedDates)];
  const r = SalonData.save(S);
  if (!r.ok) {
    toast('مقدرتش أحفظ: مساحة المتصفح امتلأت بسبب الصور. شيلي صور (أو ارفعي أقل) وحاولي تاني. تعديلاتك لسه قدامك على الشاشة متضيعتش.');
    return;
  }
  dirty = false; $('#dirty').hidden = true; renderGeneral();
  const ok = $('#saved'); ok.hidden = false; setTimeout(() => ok.hidden = true, 2500);
};
$('#reset').onclick = () => {
  if (!confirm('ترجعي كل الإعدادات والصور والعروض للوضع الافتراضي؟ (الحجوزات وكلمة السر مش هتتمسح)')) return;
  SalonData.reset(); S = SalonData.load(); dirty = false; $('#dirty').hidden = true; renderAll();
};

// لو كان داخل قبل كده على نفس التاب، افتح اللوحة على طول
if (sessionStorage.getItem(AUTH_KEY) === '1') showPanel();

// ---------- خلفية الصورة: اختيار + عمق خفيف ----------
(function bg(){
  const m = /[?&]bg=([abc])\b/.exec(location.search);
  if (m) document.documentElement.classList.add('bg-' + m[1]);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const back = $('#bgpar'), front = $('#bgfront');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const set = (x, y) => { if (document.body.classList.contains('in-panel')) return; tx = x / innerWidth - .5; ty = y / innerHeight - .5; if (!raf) raf = requestAnimationFrame(tick); };
  function tick() {
    if (document.body.classList.contains('in-panel')) { raf = 0; return; } // داخل اللوحة: بدون حركة (الزجاج + الحركة = تقل)
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    back.style.transform = 'translate3d(' + (-cx * 26).toFixed(1) + 'px,' + (-cy * 18).toFixed(1) + 'px,0)';
    front.style.transform = 'translate3d(' + (cx * 60).toFixed(1) + 'px,' + (cy * 42).toFixed(1) + 'px,0)';
    raf = (Math.abs(tx - cx) > .001 || Math.abs(ty - cy) > .001) ? requestAnimationFrame(tick) : 0;
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons || e.pointerType === 'touch') set(e.clientX, e.clientY); }, { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (t) set(t.clientX, t.clientY); }, { passive: true });
})();
