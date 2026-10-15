// Renders static/og.png (1200×630 link preview) with headless Chromium.
// Usage: node scripts/build-og.mjs   (set CHROME_PATH if Playwright's bundled browser is unavailable)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const font = (f) => `data:font/woff2;base64,${readFileSync(`static/fonts/${f}`).toString('base64')}`;
const jet = readFileSync('src/lib/components/Logo.svelte', 'utf8').match(/<svg[\s\S]*<\/svg>/)[0]
	.replace(/class=\{cls\}/, 'width="340" height="210"');

const html = `<!doctype html><html><head><style>
@font-face{font-family:G;src:url(${font('space-grotesk-700.woff2')})}
@font-face{font-family:M;src:url(${font('space-mono-700.woff2')})}
body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:M;color:#dee2f5;
background:linear-gradient(#090e1b 0%,#101932 45%,#162a4d 75%,#274872 100%);position:relative}
.grid{position:absolute;inset:0;opacity:.18;background-image:radial-gradient(#00f0ff 1.5px,transparent 1.5px);background-size:28px 28px}
.scan{position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,0) 50%,rgba(0,0,0,.25) 50%) 0 0/100% 4px}
h1{font-family:G;font-size:150px;letter-spacing:.08em;margin:0;color:#dbfcff;text-shadow:5px 5px 0 #ffba43,-5px -5px 0 #006970,0 0 40px rgba(0,240,255,.6)}
.sub{font-size:30px;letter-spacing:.3em;color:#ffd393;margin-top:18px}
.tag{display:inline-block;margin-top:40px;padding:14px 22px;background:rgba(9,14,27,.85);font-size:26px;color:#b9cacb}
.tag b{color:#00f0ff}
.wrap{position:absolute;left:80px;top:110px}
.jet{position:absolute;right:70px;top:250px;transform:rotate(-14deg)}
.trail{position:absolute;right:300px;top:390px;width:420px;border-top:4px dashed rgba(0,240,255,.7);transform:rotate(-24deg);transform-origin:right}
.chip{position:absolute;right:80px;top:80px;font-size:22px;padding:8px 14px;background:#252a38;color:#00dbe9;letter-spacing:.15em}
</style></head><body><div class="grid"></div>
<div class="trail"></div><div class="jet">${jet}</div><div class="chip">SQK-7700 · FL-600</div>
<div class="wrap"><h1>AVILLION</h1><div class="sub">THE DAILY FLIGHT</div>
<div class="tag">7 aviation prompts <b>·</b> rarer answers climb higher</div></div>
<div class="scan"></div></body></html>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.waitForTimeout(200);
await page.screenshot({ path: 'static/og.png' });
await browser.close();
console.log('wrote static/og.png');
