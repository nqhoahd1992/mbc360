// HTML -> PDF for the speaker document. npm run presentation:doc runs build.py first, then this.
// Needs playwright-core (npm i --no-save playwright-core) and a Chromium: set UI_CHECK_CHROME to its executable, otherwise the newest
// Playwright one in the user's cache is used.
const { chromium } = require('playwright-core');
const fs = require('fs');
const os = require('os');
const path = require('path');

function findChrome() {
  if (process.env.UI_CHECK_CHROME) return process.env.UI_CHECK_CHROME;
  const roots = [path.join(os.homedir(), 'Library/Caches/ms-playwright'), path.join(os.homedir(), '.cache/ms-playwright'), path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')];
  for (const root of roots) {
    if (!fs.existsSync(root)) continue;
    const dirs = fs.readdirSync(root).filter((d) => /^chromium(_headless_shell)?-\d+$/.test(d)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const d of dirs) {
      for (const rel of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-linux/chrome-headless-shell', 'chrome-win64/chrome.exe', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome']) {
        const exe = path.join(root, d, rel);
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  throw new Error('No chromium found: run `npx playwright install chromium`, or set UI_CHECK_CHROME');
}

(async () => {
  const dir = path.resolve(__dirname, '..');
  const html = path.join(dir, 'MBc360_Tai_lieu_noi_thuyet_trinh.html');
  const pdf = path.join(dir, 'MBc360_Tai_lieu_noi_thuyet_trinh.pdf');
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const page = await browser.newPage();
  await page.goto('file://' + html);
  await page.pdf({
    path: pdf, format: 'A4', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888">MBc360 · Tài liệu nói khi thuyết trình · trang <span class="pageNumber"></span>/<span class="totalPages"></span></div>',
    margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
  });
  await browser.close();
  console.log('wrote', pdf);
})();
