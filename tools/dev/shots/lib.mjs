// أدوات لقطات التطبيق المحلي: متصفح بحجم هاتف، جلسة محقونة، بلاطات الخريطة من الموقع الحي (بكاش)،
// وطبقة بيانات منسّقة فوق ردود الخادم الوهمي حتى تظهر الشاشات بمحتوى وصور بلا بيانات مستخدمين حقيقيين.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { AREAS, SELLERS, LISTINGS } from '../../../server/market_seed_data.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

export const API = 'http://127.0.0.1:8090', APP = 'http://127.0.0.1:8091';
export const HERE = { lat: 21.5690, lng: 39.1490 }; // حي الروضة، جدة
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(ROOT, '../../..');
// مجلد العمل (كاش البلاطات والمخرجات وملف الكاميرا) خارج المستودع: يضبطه run.sh
export const WORK = process.env.SHOTS_WORK || path.join(REPO, '.scratch', 'shots');
const TILES = path.join(WORK, 'tiles'); fs.mkdirSync(TILES, { recursive: true });
const now = Date.now();
const ago = (min) => new Date(now - min * 60000).toISOString();
const fut = (min) => new Date(now + min * 60000).toISOString();
const M = (f) => `${API}/shotmedia/${f}`; // تُخدم من tools/dev/shots/media عبر اعتراض الطلبات أدناه
const MK = (slug) => `${APP}/seed/market/${slug}.jpg`;
const km = (a, b) => { const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180, x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(x)) * 10) / 10; };
const sar = (h) => `${(h / 100).toLocaleString('en-US')} ر.س`;

// ---------- الأشخاص
const P = (n, nick) => ({ id: 'SA000000' + n, nickname: nick, avatarUrl: null });
export const me = P(1, 'amr'), sara = P(2, 'sara'), khalid = P(3, 'khalid'), noura = P(4, 'noura'), fahad = P(5, 'fahad'), reem = P(6, 'reem');

// ---------- الدوائر: نبقي مجموعة صغيرة من دوائر الخادم الوهمي بأسماء محايدة بدل العلامات التجارية
export const CAFE = 'biz-brew92';
export const CAFE_APP = 'biz-naslife'; // المعرّف كما يراه التطبيق بعد التبديل
const BIZ = {
  'biz-brew92': { name: 'Naslife Cafe', nameAr: 'قهوة ناس لايف', sector: 'محمصة وقهوة مختصة', description: 'قهوة مختصة تُحمَّص يومياً في حي الروضة: إسبريسو وتقطير وحبوب للبيت، مع مخبوزات طازجة كل صباح.', address: 'طريق الأمير سلطان، حي الروضة، جدة', logoUrl: M('cafelogo.jpg'), coverUrl: M('cafe.jpg'), color: '#5B2E1E', verified: true, rating: 4.8, ratingCount: 126, followers: 320, website: null, lat: 21.5728, lng: 39.1452 },
  'biz-overdose': { name: 'Marsa Roasters', nameAr: 'محمصة المرسى', sector: 'محمصة', description: 'تحميص أسبوعي وحبوب من مزارع مختارة.', address: 'حي الزهراء، جدة', color: '#1F6F5C', verified: true, rating: 4.6, ratingCount: 58, followers: 140, website: null, lat: 21.5802, lng: 39.1391, logoUrl: null, coverUrl: M('pour.jpg') },
  'biz-halfmillion': { name: 'Bait Alkabsa', nameAr: 'بيت الكبسة', category: 'restaurant', sector: 'مطعم شعبي', description: 'كبسة ومندي على الطريقة الحجازية، وجلسات عائلية.', address: 'حي الخالدية، جدة', color: '#B5472B', verified: true, rating: 4.7, ratingCount: 212, followers: 510, website: null, lat: 21.5588, lng: 39.1502, logoUrl: null, coverUrl: M('kabsa.jpg') },
  'biz-3brews': { name: 'Furn Alrawdah', nameAr: 'مخبز الروضة', sector: 'مخبز ومعجنات', description: 'كرواسون وخبز طازج من الفجر.', address: 'حي الروضة، جدة', color: '#C98A2B', verified: false, rating: 4.5, ratingCount: 41, followers: 96, website: null, lat: 21.5669, lng: 39.1541, logoUrl: null, coverUrl: M('croissants.jpg') },
  'biz-vox': { name: 'Cinema Alwajiha', nameAr: 'سينما الواجهة', sector: 'سينما', description: 'ثماني صالات وأحدث العروض على الواجهة البحرية.', address: 'الواجهة البحرية، جدة', color: '#7A1F2B', verified: true, rating: 4.4, ratingCount: 390, followers: 1200, website: null, lat: 21.6032, lng: 39.1091, logoUrl: null, coverUrl: M('cinema.jpg') },
  'biz-hilton': { name: 'Albahr Hotel', nameAr: 'فندق البحر', sector: 'فندق خمس نجوم', description: 'غرف مطلة على البحر الأحمر ومسبح مفتوح.', address: 'طريق الكورنيش، جدة', color: '#0B4F6C', verified: true, rating: 4.6, ratingCount: 870, followers: 640, website: null, lat: 21.6105, lng: 39.1068, logoUrl: null, coverUrl: M('lagoon.jpg') },
  'biz-lumi': { name: 'Alsahel Cars', nameAr: 'الساحل لتأجير السيارات', sector: 'تأجير سيارات', description: 'سيارات يومية وشهرية مع توصيل للمطار.', address: 'طريق المدينة، جدة', color: '#2B5FA8', verified: true, rating: 4.3, ratingCount: 77, followers: 85, website: null, lat: 21.5873, lng: 39.1701, logoUrl: null, coverUrl: M('road.jpg') },
  'biz-ikea': { name: 'Dar Alathath', nameAr: 'دار الأثاث', sector: 'أثاث ومفروشات', description: 'أثاث ومستلزمات منزلية بتصاميم عملية.', address: 'شارع التحلية، جدة', color: '#0058A3', verified: true, rating: 4.2, ratingCount: 64, followers: 230, website: null, logoUrl: null, coverUrl: null },
  'biz-starbucks': { name: 'Qahwa Truck', nameAr: 'عربة القهوة', sector: 'عربة قهوة متنقلة', description: 'قهوة مختصة على عجلات، كل يوم في حي.', address: 'متنقلة · جدة', color: '#1E3932', verified: false, rating: 4.9, ratingCount: 33, followers: 150, website: null, logoUrl: null, coverUrl: M('cup.jpg') },
};
const NAME_SWAP = [['برو 92', 'قهوة ناس لايف'], ['Brew 92', 'Naslife Cafe'], ['Brew92', 'Naslife Cafe'], ['brew92.com', 'naslife.app'], ['أوفردوز', 'محمصة المرسى'], ['هاف مليون', 'بيت الكبسة'], ['ثري بروز', 'مخبز الروضة'], ['فوكس سينما', 'سينما الواجهة'], ['هيلتون جدة', 'فندق البحر'], ['لومي لتأجير السيارات', 'الساحل لتأجير السيارات'], ['إيكيا', 'دار الأثاث'], ['IKEA', 'Dar Alathath'], ['ستاربكس', 'عربة القهوة'], ['مكتبة BILLY', 'لاتيه'], ['كرسي POÄNG', 'V60 تقطير'], ['طاولة LACK', 'كولد برو'], ['BILLY', 'لاتيه'], ['POÄNG', 'V60'], ['LACK', 'كولد برو']];
const isBiz = (o) => o && typeof o === 'object' && typeof o.id === 'string' && o.id.startsWith('biz-') && ('category' in o || 'nameAr' in o);
function fixBiz(o) { const x = BIZ[o.id]; if (!x) return o; Object.assign(o, x); if ('distanceKm' in o && o.lat != null) o.distanceKm = km(HERE, o); return o; }
// يمشي على أي رد: يبدّل الأسماء، ويطبّق بيانات الدوائر المنسّقة، ويحذف من القوائم الدوائر غير المنسّقة
function swapStr(v) {
  if (v === 'asset:biz/brew92.png') return M('cafelogo.jpg');
  for (const [a, b] of NAME_SWAP) if (v.includes(a)) v = v.split(a).join(b);
  if (v.includes('brew92')) v = v.split('brew92').join('naslife');
  return v;
}
function scrub(v) {
  if (typeof v === 'string') return swapStr(v);
  if (Array.isArray(v)) return v.filter((x) => !isBiz(x) || BIZ[x.id]).map(scrub);
  if (v && typeof v === 'object') { if (isBiz(v)) fixBiz(v); for (const k of Object.keys(v)) { const k2 = k.includes('brew92') ? k.split('brew92').join('naslife') : k; const x = scrub(v[k]); if (k2 !== k) delete v[k]; v[k2] = x; } return v; }
  return v;
}

// ---------- اللحظات
const pid = (n) => `cccccccc-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const post = (n, o) => ({ id: pid(n), user: o.user, kind: o.kind || 'image', mediaUrl: o.media ? M(o.media) : null, ...(o.media ? { media: [M(o.media), ...(o.more || []).map(M)] } : {}), caption: o.caption || '', bg: o.bg ?? null, overlays: o.overlays || [], tag: o.tag || 'moment', title: o.title || '', price: o.price ?? null, cta: o.cta ?? null, lat: o.lat, lng: o.lng, placeName: o.place, durationSec: null, status: 'active', views: o.views ?? 62, likes: o.likes ?? 5, liked: !!o.liked, mine: o.user.id === me.id, expiresAt: fut(60 * 30), createdAt: ago(o.ago ?? 60), expired: false, audience: 'all' });
export const POSTS = [
  post(1, { user: noura, media: 'lagoon.jpg', caption: 'هدوء البحر قبل الغروب', place: 'الروضة', lat: 21.5721, lng: 39.1467, ago: 35, likes: 24, views: 310 }),
  post(2, { user: sara, media: 'pour.jpg', more: ['latte.jpg', 'cup.jpg'], caption: 'قهوة الصباح في الروضة', place: 'الروضة', lat: 21.5731, lng: 39.1459, ago: 80, likes: 12, views: 140 }),
  post(3, { user: khalid, kind: 'text', bg: '#0275FD', caption: 'لا أجمل من الهدوء بعد يوم عاصف', overlays: [{ type: 'text', text: 'لا أجمل من الهدوء\nبعد يوم عاصف', x: 0.5, y: 0.45, scale: 1.5, rot: 0, color: '#FFFFFF', bg: null, align: 'center', font: 'bold' }], place: 'الزهراء', lat: 21.5762, lng: 39.1418, ago: 150, likes: 8 }),
  post(4, { user: fahad, media: 'balad.jpg', more: ['gate.jpg'], caption: 'رواشين جدة التاريخية', place: 'البلد', lat: 21.4858, lng: 39.1869, ago: 200, likes: 31, views: 420 }),
  post(5, { user: reem, media: 'croissants.jpg', caption: 'كرواسون طازج من الفرن', place: 'الروضة', lat: 21.5736, lng: 39.1437, ago: 260, likes: 9 }),
  post(6, { user: khalid, media: 'road.jpg', caption: 'طريق العودة', place: 'طريق المدينة', lat: 21.5861, lng: 39.1689, ago: 320, likes: 4 }),
  post(7, { user: sara, media: 'dallah.jpg', caption: 'دلة القهوة السعودية', place: 'الروضة', lat: 21.5741, lng: 39.1462, ago: 400, likes: 17 }),
  post(8, { user: noura, media: 'kabsa.jpg', caption: 'كبسة الجمعة', place: 'الخالدية', lat: 21.5585, lng: 39.1496, ago: 520, likes: 15 }),
  post(9, { user: me, media: 'gate.jpg', caption: 'باب مكة', place: 'البلد', lat: 21.4849, lng: 39.1907, ago: 1500, likes: 22, views: 260 }),
];

// ---------- السوق: من بيانات التمهيد الحقيقية (العناوين والأسعار والصور) لبائعي جدة
const sellerOf = Object.fromEntries(SELLERS.map((s, i) => [s.nick, { ...s, id: 'SB' + String(100 + i).padStart(7, '0') }]));
const lid = (n) => `44444444-4444-4444-8444-0000000000${String(n).padStart(2, '0')}`;
const PICK = ['sukkari-dates-3kg', 'rose-bouquet-25', 'chemex-6cup', 'v60-starter-kit', 'kabsa-tray-large', 'ceramic-mug-set', 'majdool-box-1kg', 'monstera-large', 'oud-gift-set', 'birthday-cake-custom', 'resin-tray-set', 'laptop-screen-replace', 'dried-flowers-vase', 'cold-brew-bottles'];
const AREA_ROT = ['الروضة، جدة', 'الزهراء، جدة', 'الخالدية، جدة', 'السلامة، جدة', 'الشاطئ، جدة', 'الحمراء، جدة', 'النزهة، جدة'];
export const MARKET = PICK.map((slug, i) => {
  const l = LISTINGS.find((x) => x.slug === slug); if (!l) throw new Error('no seed listing ' + slug);
  const s = sellerOf[l.seller] || {}; const area = AREA_ROT[i % AREA_ROT.length], [lat, lng] = AREAS[area];
  return { id: lid(i + 1), seller: { id: s.id || 'SB0000100', nickname: l.seller, avatarUrl: null }, kind: l.kind, category: l.category, title: l.title, description: l.desc, price: l.price * 100, imageUrl: MK(slug), images: [MK(slug)], placeName: area.split('،')[0], lat: lat + (i % 3) * 0.002, lng: lng + (i % 2) * 0.002, status: 'active', createdAt: ago(90 + i * 170), mine: false, payOnReceipt: i % 2 === 0, delivery: i % 3 !== 1, deliveryFee: 1500, deliveryMaxKm: 10 };
});

// ---------- الفعاليات
const eid = (n) => `22222222-2222-4222-8222-0000000000${String(n).padStart(2, '0')}`;
const nextDow = (dow, h, m) => { const d = new Date(now); d.setUTCHours(h - 3, m, 0, 0); let add = (dow - d.getUTCDay() + 7) % 7; if (add === 0 && d.getTime() < now + 20 * 3600e3) add = 7; d.setUTCDate(d.getUTCDate() + add); return d.toISOString(); };
const ev = (n, o) => ({ id: eid(n), host: o.host, vesselId: null, title: o.title, description: o.desc, startsAt: o.at, endsAt: null, placeName: o.place, lat: o.lat, lng: o.lng, cancelled: false, tiers: o.tiers.map((t, i) => ({ id: `t${n}${i}`, name: t[0], description: t[2] || '', price: t[1], quantity: 60, sold: 60 - t[3], left: t[3] })), going: o.going, myTickets: o.mine || 0, isHost: false });
export const EVENTS = [
  ev(1, { host: fahad, title: 'جولة في البلد', desc: 'جولة مشي بين بيوت جدة التاريخية مع مرشد محلي، تنتهي بقهوة في بيت قديم.', at: nextDow(5, 16, 30), place: 'جدة التاريخية', lat: 21.4858, lng: 39.1869, tiers: [['عادية', 6000, 'جولة ساعتين', 18], ['مع مرشد خاص', 12000, 'مجموعة من 6', 4]], going: 42 }),
  ev(2, { host: sara, title: 'ورشة تحضير القهوة المقطرة', desc: 'تعلّم V60 والكيمكس خطوة بخطوة، وكل الأدوات علينا.', at: nextDow(6, 19, 0), place: 'قهوة ناس لايف · الروضة', lat: 21.5728, lng: 39.1452, tiers: [['مقعد', 9000, 'يشمل الحبوب', 7]], going: 13 }),
  ev(3, { host: khalid, title: 'سينما في الهواء الطلق', desc: 'فيلم عائلي على الواجهة البحرية. أحضر كرسيك.', at: nextDow(4, 20, 30), place: 'الواجهة البحرية', lat: 21.6032, lng: 39.1091, tiers: [['دخول', 0, 'مجاناً', 120]], going: 210 }),
  ev(4, { host: noura, title: 'سوق المزارعين الأسبوعي', desc: 'خضار وتمور وعسل من المزارع مباشرة.', at: nextDow(6, 9, 0), place: 'حي الزهراء', lat: 21.5802, lng: 39.1391, tiers: [['دخول', 0, 'مجاناً', 300]], going: 88 }),
];

// ---------- العروض والوظائف
const cafePos = { lat: BIZ[CAFE].lat, lng: BIZ[CAFE].lng };
export const OFFERS = [
  { id: 'off-1', bizId: CAFE, bizName: 'قهوة ناس لايف', logoUrl: M('cafelogo.jpg'), category: 'cafe', ...cafePos, kind: 'deal', title: 'خصم 15% على طلبك', description: 'على كل المشروبات حتى السابعة مساءً', value: { pct: 15 }, membersOnly: false, startsAt: ago(180), endsAt: fut(240), distanceKm: km(HERE, cafePos) },
  { id: 'off-2', bizId: 'biz-3brews', bizName: 'مخبز الروضة', logoUrl: null, category: 'cafe', lat: BIZ['biz-3brews'].lat, lng: BIZ['biz-3brews'].lng, kind: 'deal', title: 'كرواسون + قهوة بـ 19 ريال', description: 'كل صباح حتى العاشرة', value: { pct: 20 }, membersOnly: false, startsAt: ago(600), endsAt: fut(60 * 26), distanceKm: km(HERE, BIZ['biz-3brews']) },
];
const whenAr = (isoStr) => { const d = new Date(new Date(isoStr).getTime() + 3 * 3600e3); const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']; let h = d.getUTCHours(); const mm = d.getUTCMinutes(), pm = h >= 12; h = h % 12 || 12; return `${days[d.getUTCDay()]} ${h}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${pm ? 'م' : 'ص'}`; };

// ---------- الصف والتغذية: بطاقات موحّدة كما يبنيها server/row.js
const agoTxt = (iso) => { const m = Math.round((now - new Date(iso).getTime()) / 60000); return m < 60 ? `قبل ${m} د` : m < 1440 ? `قبل ${Math.round(m / 60)} س` : m < 2880 ? 'أمس' : `قبل ${Math.round(m / 1440)} أيام`; };
const likesTxt = (n) => n === 1 ? 'إعجاب واحد' : n === 2 ? 'إعجابان' : n <= 10 ? `${n} إعجابات` : `${n} إعجاباً`;
const rowMoment = (p) => ({ kind: 'moment', id: p.id, refId: p.id, title: p.caption || p.title, subtitle: [agoTxt(p.createdAt), p.likes > 0 ? likesTxt(p.likes) : p.placeName].join(' · '), who: p.user.nickname, logoUrl: null, imageUrl: p.kind === 'image' ? p.mediaUrl : null, lat: p.lat, lng: p.lng, distanceKm: km(HERE, p), at: p.createdAt, endsAt: p.expiresAt, act: 'شاهد', payload: p });
const rowOffer = (o, ends) => ({ kind: 'offer', id: o.id, refId: o.bizId, title: o.title, subtitle: `${o.bizName} · ${ends}`, who: o.bizName, logoUrl: o.logoUrl, imageUrl: o.logoUrl, lat: o.lat, lng: o.lng, distanceKm: o.distanceKm, at: o.startsAt, endsAt: o.endsAt, act: 'استخدم', payload: {} });
const rowEvent = (e) => ({ kind: 'event', id: e.id, refId: e.id, title: e.title, subtitle: [e.placeName, whenAr(e.startsAt), e.tiers[0].price === 0 ? 'مجاناً' : `من ${sar(e.tiers[0].price)}`].join(' · '), who: e.host.nickname, logoUrl: null, imageUrl: null, lat: e.lat, lng: e.lng, distanceKm: km(HERE, e), at: e.startsAt, endsAt: null, act: 'تذكرة', payload: {} });
const rowListing = (l) => ({ kind: 'listing', id: l.id, refId: l.id, title: l.title, subtitle: `${sar(l.price)} · ${l.placeName}`, who: l.seller.nickname, logoUrl: null, imageUrl: l.imageUrl, lat: l.lat, lng: l.lng, distanceKm: km(HERE, l), at: l.createdAt, endsAt: null, act: 'اطلب', payload: {} });
const rowJob = { kind: 'job', id: 'aaaaaaaa-0000-4000-8000-00000000j001', refId: CAFE, title: 'باريستا بدوام جزئي', subtitle: 'دوام جزئي · 3,500 ر.س', who: 'قهوة ناس لايف', logoUrl: M('cafelogo.jpg'), imageUrl: null, ...cafePos, distanceKm: km(HERE, cafePos), at: ago(60 * 20), endsAt: fut(60 * 24 * 9), act: 'قدّم', payload: {} };
const truck = { lat: 21.5681, lng: 39.1477 };
const rowCircle = { kind: 'circle', id: 'biz-starbucks', refId: 'biz-starbucks', title: 'عربة القهوة', subtitle: 'هنا اليوم حتى 11:00 م · مقهى', who: 'عربة القهوة', logoUrl: null, imageUrl: null, ...truck, distanceKm: km(HERE, truck), at: ago(50), endsAt: fut(300), act: 'زيارة', cta: 'زيارة', payload: { here: true, until: fut(300), category: 'cafe' } };
export const ROW = [rowOffer(OFFERS[0], 'ينتهي 7:00 م'), rowMoment(POSTS[0]), rowMoment(POSTS[1]), rowCircle, rowListing(MARKET[3]), rowMoment(POSTS[2]), rowEvent(EVENTS[1]), rowMoment(POSTS[4]), rowJob, rowListing(MARKET[0]), rowOffer(OFFERS[1], 'ينتهي غداً'), rowEvent(EVENTS[0])].sort((a, b) => 0);
export const FEED = [rowMoment(POSTS[0]), rowListing(MARKET[1]), rowMoment(POSTS[1]), rowEvent(EVENTS[0]), rowMoment(POSTS[2]), rowMoment(POSTS[3]), rowOffer(OFFERS[0], 'ينتهي 7:00 م'), rowListing(MARKET[0]), rowMoment(POSTS[4]), rowMoment(POSTS[6]), rowJob, rowListing(MARKET[4]), rowMoment(POSTS[5]), rowMoment(POSTS[7]), rowEvent(EVENTS[2]), rowListing(MARKET[5])].map((x, i) => ({ ...x, distanceKm: x.distanceKm, feedAt: ago(20 + i * 37) }));

// ---------- المحادثات
export const CHATS = [
  { ...noura, lastType: 'text', lastContent: 'تمام، أنا أجيب القهوة', lastAt: ago(4), lastMine: false, unread: 2 },
  { ...sara, lastType: 'text', lastContent: 'نتقابل الساعة 7؟', lastAt: ago(38), lastMine: false, unread: 1 },
  { ...khalid, lastType: 'voice', lastContent: '', lastAt: ago(95), lastMine: false, unread: 0 },
  { ...fahad, lastType: 'text', lastContent: 'حجزت لنا تذكرتين لجولة البلد', lastAt: ago(60 * 5), lastMine: true, unread: 0 },
  { ...reem, lastType: 'image', lastContent: '', lastAt: ago(60 * 26), lastMine: false, unread: 0 },
];


// ---------- دوائر المجتمع
const vid = (n) => `11111111-1111-4111-8111-00000000000${n}`;
export const VESSELS = [
  { id: vid(1), name: 'كورة الخميس', topic: 'رياضة', members: 24, isPublic: false, lastPostAt: ago(5) },
  { id: vid(2), name: 'جيران الروضة', topic: 'الحي', members: 86, isPublic: true, lastPostAt: ago(42) },
  { id: vid(3), name: 'عشاق القهوة المختصة', topic: 'قهوة', members: 140, isPublic: true, lastPostAt: ago(120) },
];
const vpost = (n, v, o) => ({ id: 'vp' + n, vesselId: VESSELS[v].id, vesselName: VESSELS[v].name, type: o.type || 'text', content: o.content, caption: o.caption || '', kind: 'discussion', author: o.author, createdAt: ago(o.ago), supports: o.supports, comments: o.comments, supported: !!o.supported, unread: !!o.unread });
export const VFEED = [
  vpost(1, 0, { author: khalid, content: 'الملعب محجوز الخميس 9 مساءً، باقي 3 مقاعد. من معنا؟', ago: 5, supports: 6, comments: 4, unread: true }),
  vpost(2, 2, { author: sara, type: 'image', content: M('pour.jpg'), caption: 'محصول إثيوبي جديد، حموضة فواكه واضحة', ago: 120, supports: 18, comments: 7, supported: true }),
  vpost(3, 1, { author: noura, content: 'أحد يعرف سباكاً شاطراً في الحي؟', ago: 42, supports: 2, comments: 9 }),
];

// ---------- محادثة نورة
const msg = (id, from, type, content, min, read = true) => ({ id, sender_id: from.id, type, content, sent_at: ago(min), delivered_at: from.id === me.id ? ago(min - 1) : null, read_at: from.id === me.id && read ? ago(min - 1) : null });
export const THREAD = [
  msg('n1', noura, 'text', 'شفت لحظتك على البحر، المكان يجنن', 60 * 26),
  msg('n2', noura, 'text', 'متى نروح مع الشلة؟', 60 * 26 - 1),
  msg('n3', me, 'text', 'الخميس بعد العصر إن شاء الله', 60 * 25),
  msg('n4', me, 'image', M('lagoon.jpg'), 60 * 25 - 2),
  msg('n5', noura, 'text', 'حلو! ونمر على قهوة ناس لايف قبلها؟', 48),
  msg('m9', noura, 'text', '/meet 5م @brew92', 46),
  msg('n7', me, 'text', 'تم، نتقابل عند البوابة', 12),
  msg('n8', noura, 'text', 'تمام، أنا أجيب القهوة', 4),
];

// ---------- التنبيهات
const nt = (n, kind, title, body, data, min, read) => ({ id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa0${n}`, kind, title, body, data, readAt: read ? ago(min - 5) : null, createdAt: ago(min) });
export const NOTIFY = [
  nt(1, 'order_status', 'طلبك جاهز للاستلام', 'قهوة ناس لايف: لاتيه وكرواسون زبدة (NAS-4F2A)', { bizId: CAFE, status: 'ready' }, 6, false),
  nt(2, 'follow_moment', 'noura نشرت لحظة', 'هدوء البحر قبل الغروب', { postId: pid(1), userId: noura.id }, 35, false),
  nt(3, 'invite_joined', 'انضم صديق بدعوتك', 'reem صار على ناس لايف', { userId: reem.id, nickname: 'reem' }, 190, false),
  nt(4, 'biz_order', 'طلب جديد · قهوة ناس لايف', 'khalid: V60 تقطير × 2 بقيمة 44 ر.س', { bizId: CAFE }, 60 * 5, true),
  nt(5, 'order_status', 'تم تأكيد حجزك', 'سينما الواجهة: عرض المساء، مقعدان', { bizId: 'biz-vox', status: 'used' }, 60 * 22, true),
];

// ---------- التذاكر
const tk = (n, e, tier, paid) => ({ id: 'tk' + n, code: 'NAS-' + ['7K2M9QXA', '4F2A8C1D', 'B9D3E7F0'][n - 1], status: 'valid', paid, eventId: e.id, title: e.title, startsAt: e.startsAt, placeName: e.placeName, tier, createdAt: ago(60 * 20), usedAt: null });
export const TICKETS = [tk(1, EVENTS[0], 'عادية', 6000), tk(2, EVENTS[0], 'عادية', 6000), tk(3, EVENTS[1], 'مقعد', 9000)];

// ---------- التحويرات على ردود الخادم الوهمي. المفتاح «METHOD /path»، والقيمة دالة تستقبل الرد الأصلي وتعيد البديل
const byId = (list) => (id) => list.find((x) => x.id === id);
const exact = {
  'GET /row': (j) => ({ ...j, items: ROW, located: true }),
  'GET /feed': (j, u) => { const k = u.searchParams.get('kind') || u.searchParams.get('kinds') || ''; const scope = u.searchParams.get('scope'); let items = FEED; if (k && k !== 'all') items = items.filter((x) => k.split(',').includes(x.kind)); if (scope === 'following') items = items.filter((x) => x.kind === 'moment'); return { items, next: null, located: true }; },
  'GET /mapposts': () => POSTS,
  'GET /mapposts/feed': (j) => (Array.isArray(j) ? POSTS : { ...j, items: POSTS, posts: POSTS }),
  'GET /mapposts/mine': () => POSTS.filter((p) => p.mine),
  'GET /market': () => MARKET,
  'GET /events': () => EVENTS,
  'GET /chats': () => CHATS,
  'GET /offers/near': () => ({ items: OFFERS, located: true }),
  'GET /offers/map': (j) => (Array.isArray(j) ? OFFERS : { ...j, items: OFFERS }),
  'GET /stories': () => [],
  'GET /contacts': () => [noura, sara, khalid, fahad, reem],
  'GET /vessels/mine': () => VESSELS,
  'GET /vessels/feed': () => VFEED,
  'GET /messages/SA0000004': () => THREAD,
  'GET /presence/SA0000004': () => ({ online: true }),
  'GET /notify': () => ({ items: NOTIFY, unread: 3 }),
  'GET /notify/unread': () => ({ unread: 3 }),
  'GET /tickets': () => TICKETS,
  'GET /tickets/shares': () => ({ outgoing: [], incoming: [] }),
  'GET /biz/mine': (j) => ({ ...j, circles: (j?.circles || []).filter((c) => c.id === CAFE).map((c) => ({ ...c, myRole: 'owner', ownerId: me.id })), claims: [] }),
  'GET /me/profile': (j) => ({ ...j, bio: 'أحب القهوة والبحر، وأوثّق أماكن جدة.', skills: ['تصوير', 'قهوة مختصة'], hobbies: ['مشي', 'قراءة'], lookingFor: [] }),
  'GET /me/profile/v2': (j) => ({ ...j, displayName: 'عمرو', jobTitle: 'مصوّر', district: 'الروضة', bio: 'أحب القهوة والبحر، وأوثّق أماكن جدة.', coverUrl: M('balad.jpg'), links: [], stats: { ...(j?.stats || {}), followers: 128, following: 64, posts: 23, circles: 4 } }),
  'GET /wallet': (j) => ({ ...j, balance: 12000, points: 340, upcomingTickets: 3, recent: [{ id: 't1', kind: 'biz_order', amount: -3500, peer: null, ref: null, note: 'طلب من قهوة ناس لايف', createdAt: ago(60 * 3) }, { id: 't2', kind: 'topup', amount: 10000, peer: null, ref: null, note: 'شحن بالبطاقة', createdAt: ago(60 * 28) }, { id: 't3', kind: 'transfer_in', amount: 2500, peer: sara, ref: null, note: 'هدية', createdAt: ago(60 * 50) }] }),
};
const pattern = [
  [/^GET \/mapposts\/([0-9a-f-]{36})$/, (j, u, m) => byId(POSTS)(m[1]) ?? j],
  [/^GET \/market\/([0-9a-f-]{36})$/, (j, u, m) => byId(MARKET)(m[1]) ?? j],
  [/^GET \/events\/([0-9a-f-]{36})$/, (j, u, m) => byId(EVENTS)(m[1]) ?? j],
  [/^GET \/moments\/([0-9a-f-]{36})\/reactions$/, (j, u, m) => (byId(POSTS)(m[1]) ? { counts: REACTS, mine: null } : j)],
];
const REACTS = { '😍': 12, '😂': 3, '🔥': 7, '👏': 5 };
export const overrides = { exact, pattern };

function fetchTile(z, x, y) {
  const f = path.join(TILES, `${z}_${x}_${y}.png`);
  if (fs.existsSync(f) && fs.statSync(f).size > 100) return Promise.resolve(fs.readFileSync(f));
  return new Promise((resolve) => execFile('curl', ['-sS', '-m', '25', '--retry', '2', '-o', f, `https://naslife.app/tiles/${z}/${x}/${y}.png`], () => resolve(fs.existsSync(f) && fs.statSync(f).size > 100 ? fs.readFileSync(f) : null)));
}

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
export async function open({ dpr = 1, guest = false, width = 440, height = 956, camera = null, log = false, init = [] } = {}) {
  const args = ['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
  if (camera) args.push('--use-file-for-fake-video-capture=' + camera);
  const browser = await chromium.launch({ args, ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, locale: 'ar', timezoneId: 'Asia/Riyadh', geolocation: { latitude: HERE.lat, longitude: HERE.lng, accuracy: 15 }, permissions: ['geolocation', 'microphone', 'camera', 'notifications'], hasTouch: true });
  if (!guest) await ctx.addInitScript((v) => { try { localStorage.setItem('flutter.naslife.session.v2', v); } catch (e) {} }, JSON.stringify(JSON.stringify({ token: 'tok', user: { id: me.id, nickname: me.nickname } })));
  for (const s of init) await ctx.addInitScript(s);
  const seen = new Map();
  await ctx.route(API + '/**', async (route) => {
    const req = route.request(), u = new URL(req.url()), key = `${req.method()} ${u.pathname}`;
    try {
      const t = u.pathname.match(/^\/tiles\/(\d+)\/(\d+)\/(\d+)\.png$/);
      if (t) { const buf = await fetchTile(t[1], t[2], t[3]); return buf ? route.fulfill({ status: 200, contentType: 'image/png', headers: CORS, body: buf }) : route.fulfill({ status: 404, headers: CORS, body: '' }); }
      const sm = u.pathname.match(/^\/shotmedia\/([a-z0-9-]+\.jpg)$/);
      if (sm) { const f = path.join(ROOT, 'media', sm[1]); return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: 'image/jpeg', headers: CORS, body: fs.readFileSync(f) }) : route.fulfill({ status: 404, headers: CORS, body: '' }); }
      const sd = u.pathname.match(/^\/seed\/market\/([a-z0-9-]+\.jpg)$/);
      if (sd) { const f = path.join(REPO, 'web/seed/market', sd[1]); return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: 'image/jpeg', headers: CORS, body: fs.readFileSync(f) }) : route.fulfill({ status: 404, headers: CORS, body: '' }); }
      const back = (s) => s.split('naslife').join('brew92');
      const url2 = u.origin + back(u.pathname) + back(u.search);
      const changed = url2 !== req.url();
      const okJson = (o) => route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(o) });
      const lk = key.match(/^POST \/mapposts\/([0-9a-f-]{36})\/like$/), lp = lk && byId(POSTS)(lk[1]);
      if (lp) { lp.liked = !lp.liked; lp.likes += lp.liked ? 1 : -1; return okJson({ ok: true, liked: lp.liked, likes: lp.likes }); }
      const rk = key.match(/^(POST|DELETE) \/moments\/([0-9a-f-]{36})\/react$/);
      if (rk && byId(POSTS)(rk[2])) { let emoji = null; try { emoji = rk[1] === 'POST' ? JSON.parse(req.postData() || '{}').emoji ?? null : null; } catch (e) {} const counts = { ...REACTS }; if (emoji) counts[emoji] = (counts[emoji] || 0) + 1; return okJson({ counts, mine: emoji }); }
      if (req.method() !== 'GET') { const pd = req.postData(); return route.continue({ ...(changed ? { url: url2 } : {}), ...(pd && pd.includes('naslife') ? { postData: pd.split('biz-naslife').join('biz-brew92').split('naslife-').join('brew92-') } : {}) }); }
      if (u.pathname === '/live/wait') { await new Promise((r) => setTimeout(r, 20000)); return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ seq: Number(u.searchParams.get('after')) || 0, events: [] }) }).catch(() => {}); }
      let fn = exact[key], m = null;
      if (!fn) for (const [re, f] of pattern) { m = key.match(re); if (m) { fn = f; break; } }
      const resp = await route.fetch(changed ? { url: url2 } : {});
      const ct = resp.headers()['content-type'] || '';
      if (!ct.includes('json') && !fn) return route.fulfill({ response: resp });
      let j = null; try { j = await resp.json(); } catch (e) { j = null; }
      if (fn) j = fn(j, u, m);
      j = scrub(structuredClone(j));
      seen.set(key, (seen.get(key) || 0) + 1);
      return route.fulfill({ status: fn ? 200 : resp.status(), headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(j) });
    } catch (e) { if (log) console.log('[route error]', key, e.message); try { await route.continue(); } catch (_) {} }
  });
  await ctx.routeWebSocket(/:8090\/ws/, (ws) => { ws.onMessage(() => {}); });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  if (log) page.on('console', (m) => { const t = m.text(); if (!/tiles\//.test(t) && m.type() === 'error') console.log('[console]', t.slice(0, 300)); });
  const h = {
    browser, ctx, page, errs, seen,
    async go(hash = '', wait = 9000) { await page.goto(APP + '/' + (hash ? '#' + hash : ''), { waitUntil: 'load', timeout: 60000 }); await page.waitForFunction(() => !!document.querySelector('flutter-view, flt-glass-pane'), null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(wait); },
    async sem() { await page.evaluate(() => { const b = document.querySelector('flt-semantics-placeholder'); if (b) b.click(); }); await page.waitForTimeout(500); },
    // أسماء عناصر الدلالة الظاهرة مع مراكزها: لمعرفة أين ننقر
    async labels(filter = '') { return page.evaluate((f) => { const out = []; for (const el of document.querySelectorAll('flt-semantics')) { const lab = (el.getAttribute('aria-label') || '') || (el.children.length === 0 ? el.textContent : '') || ''; if (!lab.trim()) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; if (f && !lab.includes(f)) continue; out.push({ t: lab.replace(/\s+/g, ' ').slice(0, 70), role: el.getAttribute('role') || '', x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), w: Math.round(r.width), h: Math.round(r.height) }); } return out; }, filter); },
    async tapLabel(text, { nth = 0, wait = 1500, exactMatch = false } = {}) { const all = (await h.labels()).filter((l) => exactMatch ? l.t === text : l.t.includes(text)); if (!all[nth]) throw new Error('label not found: ' + text + ' (have ' + all.length + ')'); await page.mouse.click(all[nth].x, all[nth].y); await page.waitForTimeout(wait); return all[nth]; },
    async tap(x, y, wait = 1500) { await page.mouse.click(x, y); await page.waitForTimeout(wait); },
    async drag(x1, y1, x2, y2, wait = 1200) { await page.mouse.move(x1, y1); await page.mouse.down(); for (let i = 1; i <= 14; i++) { await page.mouse.move(x1 + (x2 - x1) * i / 14, y1 + (y2 - y1) * i / 14); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(wait); },
    async wheel(x, y, dy, times = 1, wait = 900) { await page.mouse.move(x, y); for (let i = 0; i < times; i++) { await page.mouse.wheel(0, dy); await page.waitForTimeout(160); } await page.waitForTimeout(wait); },
    async swipe(x1, y1, x2, y2, wait = 1200, steps = 12) { const c = h._cdp || (h._cdp = await ctx.newCDPSession(page)); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1 }] }); for (let i = 1; i <= steps; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + (x2 - x1) * i / steps, y: y1 + (y2 - y1) * i / steps }] }); await page.waitForTimeout(18); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(wait); },
    async waitLabel(text, timeout = 15000) { const t0 = Date.now(); while (Date.now() - t0 < timeout) { const l = (await h.labels()).filter((x) => x.t.includes(text)); if (l.length) return l[0]; await page.waitForTimeout(350); } return null; },
    async shot(file) { await page.screenshot({ path: file }); return file; },
    async close() { await browser.close(); },
  };
  return h;
}
