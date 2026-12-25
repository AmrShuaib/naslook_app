// لقطات فيديو من التطبيق المحلي (للفيديو الدعائي): كل مشهد يُسجَّل إطاراً إطاراً بساعة افتراضية،
// فتخرج الحركة سلسة 30 إطاراً/ث مهما كان الرسم بطيئاً في المتصفح الخفي.
// الاستخدام (الخادمان يعملان كما في run.sh): SHOTS_WORK=<مجلد العمل> node clips.mjs <مجلد الإخراج> [أجزاء من أسماء المشاهد...]
import fs from 'node:fs';
import path from 'node:path';
import { open as open0, POSTS, MARKET, CAFE_APP as CAFE, WORK } from './lib.mjs';

const [OUT = 'clips', ...only] = process.argv.slice(2);
const DPR = Number(process.env.CLIP_DPR || 2), FPS = 30, DT = 1000 / FPS;
const ROOT = path.join(WORK, OUT);
fs.mkdirSync(ROOT, { recursive: true });

// ساعة افتراضية تُحقن قبل كود الصفحة: المؤقتات الموجبة وrequestAnimationFrame تمر منها. في الوضع الحي تتبع الساعة
// الحقيقية، وفي وضع التسجيل (freeze) لا تتقدم إلا بـstep(ms)، فيتحرك التطبيق بمقدار إطار واحد بين كل لقطتين.
const CLOCK = `(() => {
  if (window.__clock) return;
  const P = performance, W = window;
  const N = { st: W.setTimeout.bind(W), ct: W.clearTimeout.bind(W), si: W.setInterval.bind(W), ci: W.clearInterval.bind(W), raf: W.requestAnimationFrame.bind(W), now: P.now.bind(P) };
  const VB = 2 ** 30;
  let frozen = false, vnow = 0, offset = 0, seq = 1, rafs = new Map();
  const timers = new Map();
  const now = () => (frozen ? vnow : N.now() + offset);
  P.now = now;
  W.setTimeout = function (fn, d, ...a) { d = +d || 0; if (typeof fn !== 'function' || d < 1) return N.st(fn, d, ...a); const id = VB + seq++; timers.set(id, { due: now() + d, fn, a, every: 0 }); return id; };
  W.setInterval = function (fn, d, ...a) { d = +d || 0; if (typeof fn !== 'function' || d < 1) return N.si(fn, d, ...a); const id = VB + seq++; timers.set(id, { due: now() + d, fn, a, every: d }); return id; };
  W.clearTimeout = W.clearInterval = function (id) { if (typeof id === 'number' && id >= VB) timers.delete(id); else { N.ct(id); N.ci(id); } };
  W.requestAnimationFrame = function (fn) { const id = VB + seq++; rafs.set(id, fn); return id; };
  W.cancelAnimationFrame = function (id) { rafs.delete(id); };
  function fire(t) {
    for (let g = 0; g < 5000; g++) {
      let best = null, bid = 0;
      for (const [id, x] of timers) if (x.due <= t && (!best || x.due < best.due)) { best = x; bid = id; }
      if (!best) return;
      if (frozen) vnow = Math.max(vnow, Math.min(t, best.due));
      if (best.every) best.due += best.every; else timers.delete(bid);
      try { best.fn(...best.a); } catch (e) { console.error(e); }
    }
  }
  function runRafs(t) { const cur = rafs; rafs = new Map(); for (const fn of cur.values()) { try { fn(t); } catch (e) { console.error(e); } } }
  function pump() { if (!frozen) { const t = now(); fire(t); runRafs(t); } N.raf(pump); }
  N.raf(pump);
  W.__clock = {
    freeze() { if (!frozen) { vnow = N.now() + offset; frozen = true; } return vnow; },
    unfreeze() { if (frozen) { offset = vnow - N.now(); frozen = false; } },
    step(ms) { if (!frozen) this.freeze(); const t = vnow + ms; fire(t); vnow = t; runRafs(t); return vnow; },
    settle(n) { return new Promise((res) => { let k = n || 2; const f = () => (--k <= 0 ? N.st(res, 0) : N.raf(f)); N.raf(f); }); },
    now,
  };
})();`;

const live = new Set();
const open = async (o = {}) => { const h = await open0({ dpr: DPR, init: [CLOCK], ...o }); live.add(h); return h; };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lin = (t) => t;

// مسجّل مشهد: يجمّد الساعة، ثم كل frame() يقدّمها إطاراً ويلتقط صورة. اللمس يُرسل بطابع زمني افتراضي حتى
// يحسب Flutter سرعة السحب كما لو جرى في زمن الفيديو، ودائرة صغيرة تُظهر موضع الإصبع.
async function recorder(h, name) {
  const { page, ctx } = h;
  const dir = path.join(ROOT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  await page.evaluate(() => {
    if (document.getElementById('__finger')) return;
    const d = document.createElement('div');
    d.id = '__finger';
    d.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(14,23,38,.4);box-shadow:0 2px 10px rgba(0,0,0,.28);pointer-events:none;z-index:2147483647;opacity:0';
    document.body.appendChild(d);
  });
  const base = await page.evaluate(() => performance.timeOrigin + window.__clock.freeze());
  let n = 0;
  const finger = { x: 0, y: 0, a: 0, s: 1, down: false };
  const ts = () => (base + n * DT) / 1000;
  const R = {
    dir,
    async frame() {
      await page.evaluate(([ms, f]) => { const d = document.getElementById('__finger'); d.style.opacity = String(f.a); d.style.transform = `translate(${f.x}px,${f.y}px) scale(${f.s})`; window.__clock.step(ms); return window.__clock.settle(2); }, [DT, finger]);
      await page.screenshot({ path: path.join(dir, String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 });
      n++;
      if (!finger.down && finger.a > 0) finger.a = Math.max(0, +(finger.a - 0.14).toFixed(2));
    },
    async hold(sec) { for (let i = 0, k = Math.round(sec * FPS); i < k; i++) await R.frame(); },
    async touch(type, x, y) { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 9, radiusY: 9, force: 1 }], timestamp: ts() }); },
    async tap(x, y, frames = 3) { Object.assign(finger, { x, y, a: 1, s: 0.84, down: true }); await R.frame(); await R.touch('touchStart', x, y); for (let i = 0; i < frames; i++) await R.frame(); await R.touch('touchEnd'); finger.down = false; finger.s = 1; },
    // سحب بالإصبع. curve=lin يُبقي سرعة عند الإفلات فيكمل Flutter الحركة بالقصور، وease يتوقف بهدوء
    async swipe(x1, y1, x2, y2, sec = 0.45, curve = lin) {
      const k = Math.max(3, Math.round(sec * FPS));
      Object.assign(finger, { x: x1, y: y1, a: 1, s: 0.9, down: true });
      await R.frame(); await R.touch('touchStart', x1, y1); await R.frame();
      for (let i = 1; i <= k; i++) { const t = curve(i / k), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; finger.x = x; finger.y = y; await R.touch('touchMove', x, y); await R.frame(); }
      await R.touch('touchEnd'); finger.down = false; finger.s = 1;
    },
    async type(text, per = 2) { for (const ch of text) { await page.keyboard.insertText(ch); for (let i = 0; i < per; i++) await R.frame(); } },
    get frames() { return n; },
    async end() { await page.evaluate(() => { window.__clock.unfreeze(); const d = document.getElementById('__finger'); if (d) d.style.opacity = '0'; }); await cdp.detach().catch(() => {}); console.log('ok', name, n, 'frames', (n / FPS).toFixed(1) + 's'); return n; },
  };
  return R;
}

const vis = async (h) => { await h.sem(); return (await h.labels()).filter((l) => l.y > 0 && l.y < 956 && l.x > 0 && l.x < 440); };
const find = async (h, text, pick = (a) => a[0]) => { const all = (await h.labels()).filter((l) => l.t.includes(text) && l.y > 0 && l.y < 956 && l.x > 0 && l.x < 440); const b = pick(all); if (!b) throw new Error('no ' + text); return b; };
const nav = async (h, text) => { const all = (await vis(h)).filter((l) => l.t.includes(text) && l.y > 860); if (!all[0]) throw new Error('nav ' + text); await h.tap(all[0].x, all[0].y, 4500); };
const home = async (o = {}) => { const h = await open(o); await h.go('', 12000); await h.page.waitForTimeout(2500); await h.sem(); return h; };

const chipOf = async (h, text) => find(h, text, (a) => a.filter((l) => l.t === text && l.y < 120)[0]);
const scenes = {
  // تجربة قصيرة للتأكد من أن الساعة الافتراضية واللمس يعملان
  '00-test': async () => { const h = await home(); const r = await recorder(h, '00-test'); await r.hold(0.5); await r.swipe(300, 400, 150, 520, 0.6); await r.hold(1.2); await r.end(); },

  // تصفح الخريطة: سحب الخريطة، رقيقة «لحظات»، ثم سحب بطاقة الصف والخريطة تتبعها
  '01-map': async () => {
    const h = await home(); const r = await recorder(h, '01-map');
    await r.hold(0.7);
    await r.swipe(300, 380, 170, 480, 0.7); await r.hold(0.8);
    await r.swipe(150, 330, 290, 430, 0.7); await r.hold(0.7);
    const chip = await chipOf(h, 'لحظات'); await r.tap(chip.x, chip.y); await r.hold(1.0);
    for (let i = 0; i < 2; i++) { await r.swipe(110, 832, 330, 832, 0.3); await r.hold(1.15); }
    console.log('   counter:', ((await h.labels()).filter((l) => l.t.includes(' من '))[0] || {}).t);
    await r.end();
  },
  // فتح لحظة من البطاقة، إعجاب، ثم شريط التفاعلات
  '02-moment': async () => {
    const h = await home(); const chip = await chipOf(h, 'لحظات'); await h.tap(chip.x, chip.y, 2500);
    const r = await recorder(h, '02-moment');
    await r.hold(0.6);
    const b = await find(h, 'شاهد', (a) => a.filter((l) => l.t === 'شاهد')[0]); await r.tap(b.x, b.y); await r.hold(2.4);
    const like = await find(h, 'إعجاب'); await r.tap(like.x, like.y); await r.hold(1.0);
    const re = await find(h, 'تفاعل'); await r.tap(re.x, re.y); await r.hold(0.9);
    const em = (await h.labels()).filter((l) => l.t.includes('😍'))[0] || { x: 262, y: 627 };
    await r.tap(em.x, em.y); await r.hold(1.6);
    await r.end();
  },
  // التواصل بين المستخدمين: قائمة المحادثات، فتح محادثة، كتابة رسالة وإرسالها
  '03-chat': async () => {
    const h = await home(); await nav(h, 'المحادثات');
    const r = await recorder(h, '03-chat');
    await r.hold(0.8);
    const row = await find(h, 'noura', (a) => a.filter((l) => l.y > 250)[0]); await r.tap(row.x, row.y); await r.hold(1.8);
    await r.tap(240, 922); await r.hold(0.4);
    await r.type('أنا في الطريق', 2); await r.hold(0.4);
    const send = (await h.labels()).filter((l) => l.t.includes('إرسال') && l.y > 860)[0] || { x: 30, y: 922 };
    console.log('   send at', send.x, send.y, send.t || '(fallback)');
    await r.tap(send.x, send.y); await r.hold(1.9);
    await r.end();
  },
  // دائرة أعمال كما يراها العميل: الصفحة، التمرير إلى القائمة، إضافة صنف إلى السلة
  '04-circle': async () => {
    const h = await open(); await h.go('/c/' + CAFE, 13000); await h.sem();
    const r = await recorder(h, '04-circle');
    await r.hold(0.9);
    let card = null;
    for (let i = 0; i < 9 && !card; i++) { await r.swipe(220, 720, 220, 330, 0.5, ease); await r.hold(0.3); card = (await h.labels()).filter((l) => l.t.startsWith('كورتادو') && l.y > 160 && l.y < 640)[0]; }
    if (!card) throw new Error('menu item not reached');
    const btn = (await h.labels()).filter((l) => l.t === 'اطلب' && l.y > 60 && l.y < 880).sort((a, c) => Math.abs(a.y - card.y) - Math.abs(c.y - card.y))[0];
    await r.hold(0.3); await r.tap(btn.x, btn.y); await r.hold(1.1);
    const add = await find(h, 'أضف إلى السلة'); await r.tap(add.x, add.y); await r.hold(1.6);
    await r.end();
  },
  // صاحب النشاط: مكتب الدائرة (الاكتمال والإيرادات) ثم تبويب القائمة
  '05-desk': async () => {
    const h = await open(); await h.go('/manage', 13000); await h.sem();
    const r = await recorder(h, '05-desk');
    await r.hold(1.1);
    await r.swipe(220, 720, 220, 360, 0.6, ease); await r.hold(0.9);
    await r.swipe(220, 720, 220, 420, 0.6, ease); await r.hold(1.0);
    const tab = await find(h, 'القائمة', (a) => a.filter((l) => l.y < 120)[0]); await r.tap(tab.x, tab.y); await r.hold(1.9);
    await r.end();
  },
  // السوق: التمرير بين العروض ثم فتح عرض
  '06-market': async () => {
    const h = await home(); await nav(h, 'السوق'); await h.page.waitForTimeout(2500);
    const r = await recorder(h, '06-market');
    await r.hold(0.9);
    await r.swipe(220, 700, 220, 330, 0.55, ease); await r.hold(0.8);
    await r.swipe(220, 640, 220, 400, 0.5, ease); await r.hold(0.6);
    const card = (await h.labels()).filter((l) => /ر\.س/.test(l.t) && l.y > 220 && l.y < 620 && l.x > 0 && l.x < 440 && l.w > 100)[0];
    if (!card) throw new Error('no listing card in view');
    await r.tap(card.x, card.y - 40); await r.hold(2.2);
    await r.end();
  },
  // استكشف: صف الفعاليات ثم صفحة فعالية وتذاكرها
  '07-explore': async () => {
    const h = await home(); await nav(h, 'استكشف'); await h.page.waitForTimeout(2000);
    const r = await recorder(h, '07-explore');
    await r.hold(0.9);
    await r.swipe(120, 235, 330, 235, 0.45, ease); await r.hold(0.7);
    await r.swipe(330, 235, 130, 235, 0.45, ease); await r.hold(0.5);
    const ev = await find(h, 'جولة في البلد'); await r.tap(ev.x, ev.y); await r.hold(2.4);
    await r.end();
  },
  // العرض العمودي: لحظات تملأ الشاشة وتُسحب للأعلى
  '08-vertical': async () => {
    const h = await home(); const b = await find(h, 'عرض عمودي'); await h.tap(b.x, b.y, 3500);
    const chip = (await vis(h)).filter((l) => l.t === 'لحظات' && l.y < 120)[0]; if (chip) await h.tap(chip.x, chip.y, 4500);
    const r = await recorder(h, '08-vertical');
    await r.hold(1.3);
    for (let i = 0; i < 3; i++) { await r.swipe(220, 690, 220, 250, 0.3); await r.hold(1.35); }
    await r.end();
  },
  // نشر لحظة: الكاميرا، الالتقاط، ثم شاشة النشر
  '09-post': async () => {
    const h = await home({ camera: path.join(WORK, 'cam.y4m') });
    const r = await recorder(h, '09-post');
    await r.hold(0.6);
    const plus = await find(h, 'لحظة جديدة'); await r.tap(plus.x, plus.y); await r.hold(2.2);
    await r.tap(220, 893); await r.hold(1.7);
    const nx = await find(h, 'التالي'); await r.tap(nx.x, nx.y); await r.hold(2.2);
    await r.end();
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(scenes)) {
  if (only.length ? !only.some((o) => name.includes(o)) : name.startsWith('00')) continue;
  const t0 = Date.now();
  try { await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('scene timeout')), 900000))]); } catch (e) { failed++; console.log('FAIL', name, String(e.message).split('\n')[0]); }
  for (const h of live) { try { await h.close(); } catch (e) {} }
  live.clear();
  console.log('  ', name, Math.round((Date.now() - t0) / 1000) + 's');
}
console.log(failed ? `DONE with ${failed} failed` : 'DONE all ok');
process.exit(failed ? 1 : 0);
