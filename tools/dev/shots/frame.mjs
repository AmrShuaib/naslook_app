// إطار الهاتف: خلفية فاتحة وجسم الهاتف، ومكان الشاشة شفاف ليظهر التسجيل من تحته
// الاستخدام: node frame.mjs <frame.png>  (يستدعيه compose.sh)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
<defs>
  <mask id="hole"><rect width="1080" height="1920" fill="#fff"/><rect x="126" y="60" width="828" height="1799" rx="56" fill="#000"/></mask>
  <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6F8FC"/><stop offset="1" stop-color="#E6ECF5"/></linearGradient>
  <radialGradient id="glow" cx="0.5" cy="0.42" r="0.6"><stop offset="0" stop-color="#0275FD" stop-opacity="0.10"/><stop offset="1" stop-color="#0275FD" stop-opacity="0"/></radialGradient>
  <filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="26"/></filter>
</defs>
<g mask="url(#hole)">
  <rect width="1080" height="1920" fill="url(#bg)"/>
  <rect width="1080" height="1920" fill="url(#glow)"/>
  <rect x="120" y="70" width="840" height="1815" rx="70" fill="#0E1726" opacity="0.30" filter="url(#sh)"/>
  <rect x="112" y="46" width="856" height="1827" rx="70" fill="#0E1726"/>
  <rect x="114" y="48" width="852" height="1823" rx="68" fill="none" stroke="#46546A" stroke-width="2"/>
</g></svg>`;
fs.writeFileSync(out + '.html', `<body style="margin:0;background:transparent">${svg}</body>`);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await p.goto('file://' + out + '.html'); await p.screenshot({ path: out, omitBackground: true }); await b.close(); console.log('frame written');
