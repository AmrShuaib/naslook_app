// يجمع لقطات الشاشات في ملف PDF واحد: صفحة فهرس مصغّرات، ثم شاشة في كل صفحة باسمها.
// الاستخدام: node tools/dev/shots/pdf.mjs <مجلد لقطات shots.mjs> <الملف الناتج.pdf> [عنوان فرعي]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const [IN, OUT, SUB = 'أهم 20 شاشة من النسخة الحالية · بيانات تجريبية'] = process.argv.slice(2);
if (!IN || !OUT) { console.error('usage: node pdf.mjs <shots dir> <out.pdf> [subtitle]'); process.exit(2); }
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../..');

// الشاشات المختارة بترتيب العرض: [ملف المشهد، الاسم، الوصف]
const SHOTS = [
  ['01-welcome', 'الترحيب', 'أول ما يراه الزائر الجديد.'],
  ['02-map', 'الخريطة', 'الرئيسية: دبابيس حسب النوع وبطاقة الأقرب.'],
  ['03-map-stories', 'قصص الخريطة', 'عند التقريب يظهر شريط بما في الإطار.'],
  ['04-vertical', 'العرض العمودي', 'منشور يملأ الشاشة ويُسحب للأعلى.'],
  ['05-moments', 'اللحظات', 'شبكة بكل الأنواع، الأحدث أولاً.'],
  ['06-viewer', 'عارض اللحظة', 'صورة كاملة مع الإعجاب والحفظ والمراسلة.'],
  ['07-camera', 'الكاميرا', 'صورة أو فيديو أو نص.'],
  ['08-publish', 'النشر', 'أين تظهر، من يراها، وكم تبقى.'],
  ['09-circles', 'الدوائر', 'دوائري وآخر ما نُشر فيها.'],
  ['10-circle', 'دائرة أعمال', 'الصفحة العامة للنشاط التجاري.'],
  ['11c-checkout', 'إتمام الطلب', 'الأصناف ووقت الاستلام والدفع.'],
  ['12-desk', 'مكتب الدائرة', 'لوحة صاحب النشاط: الاكتمال والإيرادات.'],
  ['13-market', 'السوق', 'عروض المستخدمين بالصور والأسعار.'],
  ['14-listing', 'صفحة العرض', 'التفاصيل والطلب وسؤال البائع.'],
  ['15-explore', 'استكشف', 'الفعاليات وكل ما يُحجز.'],
  ['16-event', 'الفعالية', 'الموعد والمكان وفئات التذاكر.'],
  ['17-chats', 'المحادثات', 'القائمة مع غير المقروء والطلبات.'],
  ['18-thread', 'المحادثة', 'رسائل وصور وبطاقة موعد.'],
  ['19-myspace', 'ماي سبيس', 'الملف والإحصاءات واكتمال الحساب.'],
  ['20-invite', 'بطاقة الدعوة', 'رمز QR تدعو به صديقاً.'],
];

// JPEG بدل PNG داخل الملف حتى يبقى حجمه معقولاً (المتصفح يضمّن JPEG كما هو)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-pdf-'));
const pad = (n) => String(n).padStart(2, '0');
SHOTS.forEach(([file], i) => {
  const src = path.join(IN, file + '.png');
  if (!fs.existsSync(src)) throw new Error('missing screenshot: ' + src);
  execFileSync('convert', [src, '-quality', '82', path.join(tmp, pad(i + 1) + '.jpg')]);
  execFileSync('convert', [src, '-resize', '225x', '-quality', '80', path.join(tmp, 't' + pad(i + 1) + '.jpg')]);
});
const font = (w, f) => `@font-face { font-family: Rubik; font-weight: ${w}; src: url('file://${REPO}/fonts/${f}') format('truetype'); }`;
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
${font(400, 'Rubik-Regular.ttf')} ${font(500, 'Rubik-Medium.ttf')} ${font(700, 'Rubik-Bold.ttf')}
@page { size: 440px 1016px; margin: 0; }
* { box-sizing: border-box; margin: 0; }
body { font-family: Rubik, sans-serif; color: #0E1726; background: #FFFFFF; }
.page { width: 440px; height: 1016px; page-break-after: always; overflow: hidden; position: relative; }
.page:last-child { page-break-after: auto; }
.cover { padding: 36px 16px 0; display: flex; flex-direction: column; gap: 18px; }
.cover img.logo { width: 56px; height: 56px; object-fit: contain; }
.cover h1 { font-size: 30px; line-height: 40px; font-weight: 700; }
.cover .sub { font-size: 14px; line-height: 22px; color: #4B5768; margin-top: 2px; }
.grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px 8px; }
.cell { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.cell img { width: 100%; aspect-ratio: 880 / 1912; object-fit: cover; border-radius: 8px; border: 1px solid #DCE2EA; display: block; }
.cell span { font-size: 10px; line-height: 14px; font-weight: 500; height: 28px; overflow: hidden; }
.cell b { color: #0A6AE8; font-weight: 700; margin-inline-end: 3px; }
.head { height: 60px; padding: 0 16px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #DCE2EA; }
.head .n { font-size: 22px; font-weight: 700; color: #0A6AE8; font-variant-numeric: tabular-nums; }
.head .t { font-size: 18px; font-weight: 700; }
.head .d { font-size: 12px; color: #4B5768; margin-inline-start: auto; text-align: left; max-width: 230px; line-height: 17px; }
.page > img.shot { width: 440px; height: 956px; display: block; }
</style></head><body>
<section class="page cover">
  <div><img class="logo" src="file://${REPO}/tools/brand/naslife_symbol.png" alt=""><h1>شاشات ناس لايف</h1><p class="sub">${SUB}</p></div>
  <div class="grid">${SHOTS.map((s, i) => `<div class="cell"><img src="file://${tmp}/t${pad(i + 1)}.jpg" alt=""><span><b>${pad(i + 1)}</b>${s[1]}</span></div>`).join('')}</div>
</section>
${SHOTS.map((s, i) => `<section class="page"><div class="head"><span class="n">${pad(i + 1)}</span><span class="t">${s[1]}</span><span class="d">${s[2]}</span></div><img class="shot" src="file://${tmp}/${pad(i + 1)}.jpg" alt=""></section>`).join('\n')}
</body></html>`;
const htmlFile = path.join(tmp, 'doc.html');
fs.writeFileSync(htmlFile, html);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('file://' + htmlFile, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: OUT, width: '440px', height: '1016px', printBackground: true, preferCSSPageSize: true });
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('written', OUT, Math.round(fs.statSync(OUT).size / 1024) + ' KB', SHOTS.length + 1, 'pages');
