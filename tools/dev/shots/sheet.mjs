// ورقة مراجعة: يصفّ لقطات في صف واحد مع أسمائها
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, scaleStr, ...files] = process.argv.slice(2); const sc = Number(scaleStr);
const html = '<body style="margin:0;background:#333;display:flex;gap:8px;padding:8px;font:13px sans-serif;color:#fff;align-items:flex-start">' + files.map((f) => `<div><div style="padding:0 0 4px">${path.basename(f)}</div><img src="file://${path.resolve(f)}" style="width:${Math.round(440 * sc)}px;display:block"></div>`).join('') + '</body>';
fs.writeFileSync(out + '.html', html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: Math.round((440 * sc + 8) * files.length + 8), height: Math.round(956 * sc + 40) } });
await p.goto('file://' + path.resolve(out + '.html')); await p.waitForTimeout(500); await p.screenshot({ path: out }); await b.close();
