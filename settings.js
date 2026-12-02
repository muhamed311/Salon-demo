// =====================================================
//  SalonData — طبقة البيانات الوحيدة في الموقع واللوحة
// -----------------------------------------------------
//  كل حاجة صاحب الصالون بيغيرها من لوحة التحكم (admin.html)
//  بتتخزن من خلال الملف ده بس: الإعدادات، الصور، العروض،
//  الآراء، المواعيد، الألوان، الحجوزات، كلمة السر.
//
//  النسخة التجريبية: التخزين في متصفح الجهاز (localStorage)
//  فالتعديلات بتظهر على نفس الجهاز بس.
//
//  لما المشروع يتباع ويبقى ليه سيرفر حقيقي: غيّر دوال
//  load / save / bookings / saveBookings / checkPassword /
//  setPassword تحت بس (مثلاً Firebase أو Supabase) وباقي
//  الموقع واللوحة هيفضلوا شغالين زي ما هم.
// =====================================================
const SalonData = (() => {
  const KEY = 'salon_settings_v1';
  const BOOKINGS_KEY = 'salon_bookings_v1';
  const PASS_KEY = 'salon_admin_pw_v1';
  const DEFAULT_PASS = 'lumiere123';
  const QUOTA = 5000000; // تقريبي: حد تخزين المتصفح بالحروف
  const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  const DEFAULTS = {
    salonName: 'لوميير',
    wa: '201000000000', // رقم مثال. يتغير من لوحة التحكم
    address: 'شارع الجمهورية، أخميم، سوهاج',
    hours: 'كل يوم من 10 صباحًا حتى 10 مساءً',
    heroEyebrow: 'جمالك مسؤوليتنا',
    heroSub: 'شعر، مكياج، بشرة وأظافر على إيد أمهر الخبيرات، في مكان هادي وفخم يستاهلك.',
    bookLead: 'املي البيانات وهنكمل معاكِ على واتساب',
    logoImg: '',
    theme: { plum: '#3a1230', gold: '#d9a66b', rose: '#c9788f' },
    gallery: [
      { label: 'شعر', img: '' }, { label: 'مكياج', img: '' }, { label: 'أظافر', img: '' },
      { label: 'عروسة', img: '' }, { label: 'بشرة', img: '' }
    ],
    services: [
      { icon: '✂',  title: 'قص وتسريحات',   desc: 'قصات عصرية وتسريحات للمناسبات والسهرات.', img: '' },
      { icon: '🎨', title: 'صبغة وهايلايت', desc: 'ألوان طبيعية ولامعة بمنتجات آمنة على الشعر.', img: '' },
      { icon: '💄', title: 'مكياج',         desc: 'مكياج سواريه وخطوبة ويومي بلمسة تناسب وشك.', img: '' },
      { icon: '✨', title: 'عناية بالبشرة', desc: 'تنظيف عميق وجلسات ترطيب ونضارة.', img: '' },
      { icon: '💅', title: 'أظافر',         desc: 'مانيكير وباديكير وجل وتصاميم مميزة.', img: '' },
      { icon: '👰', title: 'باقات العروس',  desc: 'تجهيز كامل ليوم العمر بشعر ومكياج وبشرة.', img: '' }
    ],
    prices: {
      hair:  [['قص شعر', 150], ['سشوار', 100], ['صبغة كاملة', 600], ['هايلايت', 900], ['كيراتين', 1500]],
      face:  [['مكياج يومي', 500], ['مكياج سواريه', 900], ['تنظيف بشرة عميق', 450], ['ماسك ترطيب', 300]],
      nails: [['مانيكير', 120], ['باديكير', 150], ['جل', 250], ['نيل آرت', 350]]
    },
    // مواعيد الحجز: أيام الأجازة الأسبوعية (0 = الأحد ... 6 = السبت)، تواريخ مقفولة، وحد أقصى للحجوزات في اليوم (0 = بدون حد)
    avail: { closedDays: [], closedDates: [], maxPerDay: 0 },
    // عروض: { title, desc, badge, from, to }  (التواريخ yyyy-mm-dd والعرض بينتهي لوحده بعد تاريخ "to")
    offers: [],
    reviews: [
      { name: 'سارة م.',  text: 'أحلى ميك أب في يوم خطوبتي، والتعامل راقي جدًا.', stars: 5, hidden: false },
      { name: 'منى ع.',   text: 'المكان نضيف وهادي والصبغة طلعت بالظبط زي ما حلمت.', stars: 5, hidden: false },
      { name: 'هدى ك.',   text: 'جلسة البشرة فرقت معايا من أول مرة، هرجع تاني أكيد.', stars: 5, hidden: false }
    ]
  };

  const clone = o => JSON.parse(JSON.stringify(o));

  function load() {
    const d = clone(DEFAULTS);
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (s && typeof s === 'object') {
      Object.keys(s).forEach(k => { if (s[k] != null) d[k] = s[k]; });
      d.theme = Object.assign({}, DEFAULTS.theme, s.theme || {});
      d.avail = Object.assign({}, DEFAULTS.avail, s.avail || {});
    }
    // توافق مع النسخ القديمة: الجاليري كان أسماء بس
    d.gallery = (d.gallery || []).map(g => typeof g === 'string' ? { label: g, img: '' } : { label: g.label || '', img: g.img || '' });
    d.services = (d.services || []).map(x => Object.assign({ img: '' }, x));
    ['closedDays', 'closedDates'].forEach(k => { if (!Array.isArray(d.avail[k])) d.avail[k] = []; });
    if (!Array.isArray(d.offers)) d.offers = [];
    if (!Array.isArray(d.reviews)) d.reviews = [];
    return d;
  }

  // بترجع { ok:true } أو { ok:false, full:true/false }
  function save(settings) {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); return { ok: true }; }
    catch (e) { return { ok: false, full: true }; }
  }

  function reset() { localStorage.removeItem(KEY); }

  // ---------- الحجوزات ----------
  function bookings() {
    let l = [];
    try { l = JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || []; } catch (e) {}
    return l.map((b, i) => Object.assign({ id: 'old' + i, status: 'new', phone: '' }, b));
  }
  function saveBookings(list) {
    try { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list.slice(0, 300))); return true; } catch (e) { return false; }
  }
  function addBooking(b) {
    const list = bookings();
    list.unshift(Object.assign({ id: 'b' + Date.now() + Math.random().toString(36).slice(2, 6), status: 'new' }, b));
    return saveBookings(list);
  }
  function updateBooking(id, patch) {
    const list = bookings().map(b => b.id === id ? Object.assign(b, patch) : b);
    return saveBookings(list);
  }
  function removeBooking(id) { return saveBookings(bookings().filter(b => b.id !== id)); }
  function countForDate(date) {
    return bookings().filter(b => b.date === date && b.status !== 'cancelled').length;
  }

  // ---------- المواعيد ----------
  function today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fmtDate(iso) { return String(iso || '').split('-').reverse().join('/'); }
  function dayStatus(s, date) {
    if (!date) return { ok: true };
    const a = s.avail || DEFAULTS.avail;
    const dn = DAYS[new Date(date + 'T12:00:00').getDay()];
    if ((a.closedDates || []).includes(date)) return { ok: false, msg: 'الصالون مقفول يوم ' + fmtDate(date) + ' (أجازة). اختاري يوم تاني من فضلك.' };
    if ((a.closedDays || []).includes(new Date(date + 'T12:00:00').getDay())) return { ok: false, msg: 'الصالون مقفول يوم ' + dn + ' (أجازة أسبوعية). اختاري يوم تاني من فضلك.' };
    const max = +a.maxPerDay || 0;
    if (max > 0 && countForDate(date) >= max) return { ok: false, msg: 'الحجوزات يوم ' + fmtDate(date) + ' اكتملت. اختاري يوم تاني من فضلك.' };
    return { ok: true };
  }

  // ---------- العروض ----------
  function offerState(o) {
    const t = today();
    if (o.from && t < o.from) return 'soon';
    if (o.to && t > o.to) return 'expired';
    return 'active';
  }
  function activeOffers(s) { return (s.offers || []).filter(o => o.title && offerState(o) === 'active'); }

  // ---------- كلمة السر ----------
  async function hash(p) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lumiere:' + p));
      return 's:' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
    return 'p:' + p;
  }
  function isDefaultPass() { return !localStorage.getItem(PASS_KEY); }
  async function checkPassword(p) {
    const stored = localStorage.getItem(PASS_KEY);
    return stored ? (await hash(p)) === stored : p === DEFAULT_PASS;
  }
  async function setPassword(p) {
    try { localStorage.setItem(PASS_KEY, await hash(p)); return true; } catch (e) { return false; }
  }

  // ---------- المساحة ----------
  function usage() {
    let n = 0;
    [KEY, BOOKINGS_KEY].forEach(k => { n += (localStorage.getItem(k) || '').length; });
    return { used: n, quota: QUOTA, pct: Math.min(100, Math.round(n / QUOTA * 100)) };
  }

  return { load, save, reset, bookings, saveBookings, addBooking, updateBooking, removeBooking, countForDate,
    today, fmtDate, dayStatus, offerState, activeOffers, checkPassword, setPassword, isDefaultPass, usage, DAYS, DEFAULTS };
})();
