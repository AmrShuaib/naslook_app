// لقطات أهم شاشات التطبيق من النسخة المحلية. يُشغَّل عبر run.sh: node shots.mjs <مجلد الإخراج داخل مجلد العمل> <dpr> [أجزاء من أسماء المشاهد...]
import fs from 'node:fs';
import path from 'node:path';
import { open as open0, POSTS, MARKET, CAFE_APP as CAFE, WORK } from './lib.mjs';
const live = new Set();
const open = async (o) => { const h = await open0(o); live.add(h); return h; };
const [OUT = 'out', DPR = '2', ...only] = process.argv.slice(2);
const ROOT = WORK;
fs.mkdirSync(path.join(ROOT, OUT), { recursive: true });
const dpr = Number(DPR);
const f = (name) => path.join(ROOT, OUT, name + '.png');
const snap = async (h, name) => { await h.shot(f(name)); console.log('ok', name); };
const vis = async (h) => { await h.sem(); return (await h.labels()).filter((l) => l.y > 0 && l.y < 956 && l.x > 0 && l.x < 440); };
const nav = async (h, text) => { const all = (await vis(h)).filter((l) => l.t.includes(text) && l.y > 860); if (!all[0]) throw new Error('nav ' + text); await h.tap(all[0].x, all[0].y, 4500); };
const home = async (opts = {}) => { const h = await open({ dpr, ...opts }); await h.go('', 12000); return h; };
const tapText = async (h, text, wait = 4000, pick = (a) => a[0]) => { const all = (await vis(h)).filter((l) => l.t.includes(text)); const b = pick(all); if (!b) throw new Error('no ' + text); await h.tap(b.x, b.y, wait); };
const scrollTo = async (h, text, { minY = 150, maxY = 760, max = 40 } = {}) => { for (let i = 0; i < max; i++) { const hit = (await vis(h)).filter((l) => l.t.includes(text) && l.y >= minY && l.y <= maxY)[0]; if (hit) return hit; await h.wheel(220, 520, 260, 1, 650); } throw new Error('scrollTo: ' + text); };
const orderItem = async (h, title) => { const L = (await vis(h)).filter((l) => l.y > 60 && l.y < 880); const card = L.filter((l) => l.t.startsWith(title))[0], btns = L.filter((l) => l.t === 'اطلب'); if (!card || !btns.length) throw new Error('no item ' + title); const b = btns.sort((a, c) => Math.abs(a.y - card.y) - Math.abs(c.y - card.y))[0]; await h.tap(b.x, b.y, 3000); await tapText(h, 'أضف إلى السلة', 3000); };

const scenes = {
  '01-welcome': async () => { const h = await open({ dpr, guest: true }); await h.go('', 10000); await snap(h, '01-welcome'); await h.close(); },
  '02-map': async () => { const h = await home(); await h.page.waitForTimeout(3000); await snap(h, '02-map'); await h.close(); },
  '03-map-stories': async () => { const h = await home(); let ok = false; for (let i = 0; i < 14 && !ok; i++) { await h.wheel(220, 430, -100, 1, 1800); ok = (await vis(h)).some((l) => l.t.includes('في هذا الإطار')); } if (!ok) throw new Error('stories strip did not appear'); await h.page.waitForTimeout(6000); await snap(h, '03-map-stories'); await h.close(); },
  '04-vertical': async () => { const h = await home(); await tapText(h, 'عرض عمودي', 3500); const chip = (await vis(h)).filter((l) => l.t === 'لحظات' && l.y < 120)[0]; if (chip) await h.tap(chip.x, chip.y, 5000); await snap(h, '04-vertical'); await h.close(); },
  '05-moments': async () => { const h = await home(); await h.swipe(70, 83, 400, 83, 900); await h.swipe(70, 83, 400, 83, 900); const c = (await vis(h)).filter((l) => l.t === 'اللحظات' && l.y < 120)[0]; if (!c) throw new Error('chip اللحظات not visible'); await h.tap(c.x, c.y, 9000); await snap(h, '05-moments'); await h.close(); },
  // العارض ينتقل تلقائياً بعد ثوانٍ، فنلتقط فور ظهوره
  '06-viewer': async () => { const h = await open({ dpr }); await h.page.goto('http://127.0.0.1:8091/#/m/' + POSTS[0].id, { waitUntil: 'load' }); await h.page.waitForFunction(() => !!document.querySelector('flutter-view, flt-glass-pane'), null, { timeout: 60000 }); const t0 = Date.now(); let ok = false; while (Date.now() - t0 < 30000) { await h.page.waitForTimeout(400); const L = await vis(h).catch(() => []); if (L.some((l) => l.t.includes('مراسلة') || l.t.includes('تفاعل'))) { ok = true; break; } } if (!ok) throw new Error('viewer not detected'); await h.page.waitForTimeout(1300); await snap(h, '06-viewer'); await h.close(); },
  '07-camera': async () => { const h = await home({ camera: path.join(ROOT, 'cam.y4m') }); await tapText(h, 'لحظة جديدة', 7000); await snap(h, '07-camera'); await h.tap(220, 893, 5000); await snap(h, '08a-edit'); await tapText(h, 'التالي', 5000); await snap(h, '08-publish'); await h.close(); },
  '09-circles': async () => { const h = await home(); await nav(h, 'الدوائر'); await h.page.waitForTimeout(2000); await snap(h, '09-circles'); await h.close(); },
  '10-circle': async () => { const h = await open({ dpr }); await h.go('/c/' + CAFE, 13000); await snap(h, '10-circle'); await scrollTo(h, 'كورتادو', { minY: 150, maxY: 330 }); await h.page.waitForTimeout(1200); await snap(h, '11b-menu'); await orderItem(h, 'كورتادو'); await orderItem(h, 'V60 تقطير'); await tapText(h, 'السلة ·', 4500, (a) => a.filter((l) => l.y > 860).pop()); await snap(h, '11-cart'); try { await tapText(h, 'إتمام الطلب', 5000); await snap(h, '11c-checkout'); } catch (e) { console.log('  no checkout', e.message); } await h.close(); },
  '12-desk': async () => { const h = await open({ dpr }); await h.go('/manage', 13000); await snap(h, '12-desk'); await h.close(); },
  '13-market': async () => { const h = await home(); await nav(h, 'السوق'); await h.page.waitForTimeout(3500); await snap(h, '13-market'); await h.close(); },
  '14-listing': async () => { const h = await open({ dpr }); await h.go('/l/' + MARKET[1].id, 13000); await snap(h, '14-listing'); await h.close(); },
  '15-explore': async () => { const h = await home(); await nav(h, 'استكشف'); await h.page.waitForTimeout(2000); await snap(h, '15-explore'); await tapText(h, 'جولة في البلد', 5000); await snap(h, '16-event'); await h.close(); },
  '17-chats': async () => { const h = await home(); await nav(h, 'المحادثات'); await snap(h, '17-chats'); await tapText(h, 'noura', 7000); await snap(h, '18-thread'); await h.close(); },
  '19-myspace': async () => { const h = await home(); await nav(h, 'ماي سبيس'); await h.page.waitForTimeout(1500); await snap(h, '19-myspace'); await scrollTo(h, 'المحفظة', { minY: 150, maxY: 420 }); await h.page.waitForTimeout(1000); await snap(h, '19b-myspace-wallet'); await scrollTo(h, 'بطاقة الدعوة'); await tapText(h, 'بطاقة الدعوة', 6500); await snap(h, '20-invite'); await h.close(); },
  '21-extras': async () => { const h = await home(); await tapText(h, 'التنبيهات', 4500); await snap(h, '21-notify'); await h.close(); const g = await open({ dpr }); await g.go('/u/sara', 13000); await snap(g, '22-profile'); await g.close(); },
};
let failed = 0;
for (const [name, fn] of Object.entries(scenes)) { if (only.length && !only.some((o) => name.includes(o))) continue; const t0 = Date.now(); try { await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('scene timeout')), 150000))]); } catch (e) { failed++; console.log('FAIL', name, String(e.message).split('\n')[0]); } for (const h of live) { try { await h.close(); } catch (e) {} } live.clear(); console.log('  ', name, Math.round((Date.now() - t0) / 1000) + 's'); }
console.log(failed ? `DONE with ${failed} failed` : 'DONE all ok');
process.exit(failed ? 1 : 0);
