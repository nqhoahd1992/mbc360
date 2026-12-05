// Driver for the real UI: a user, a browser, screenshots. Nothing here talks to the API; the session is a cookie minted by apps/api/scripts/session-cookie.ts.
const { chromium } = require('c:/Users/HòaNguyễn/MBC Project/mbc360/mbc360-app/node_modules/playwright-core');
const fs = require('fs'), path = require('path');
const OUT = 'c:/Users/HòaNguyễn/MBC Project/mbc360/mbc360-app/shots/uitest';
fs.mkdirSync(OUT, { recursive: true });
const root = path.join(process.env.LOCALAPPDATA, 'ms-playwright');
const d = fs.readdirSync(root).filter((x) => /^chromium-\d+$/.test(x)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))[0];
const BASE = 'http://localhost:5198';
async function open(email = 'app.admin@maxbiocare.com', width = 1440, height = 900) {
  const browser = await chromium.launch({ executablePath: path.join(root, d, 'chrome-win64', 'chrome.exe'), headless: true });
  const ctx = await browser.newContext({ viewport: { width, height } });
  const token = require('child_process').execFileSync('npx', ['tsx', 'scripts/session-cookie.ts', email], { cwd: path.resolve(__dirname, '../../apps/api'), encoding: 'utf8' }).trim();
  await ctx.addCookies([{ name: 'mbc360_session', value: token, url: BASE }]);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => console.log('PAGE ERROR:', e.message));
  return { browser, ctx, page };
}
async function go(page, hash, wait = 1500) { await page.goto(BASE + '/#' + hash, { waitUntil: 'networkidle' }); await page.waitForTimeout(wait); }
async function shot(page, name, sel) { const f = `${OUT}/${name}.png`; if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f, fullPage: false }); return f; }
module.exports = { open, go, shot, BASE, OUT };
// Antd form helpers: find a form item by its label text, inside a scope (page or a dialog locator).
function item(scope, label) { return scope.locator('.ant-form-item').filter({ has: scope.page ? scope.page().locator(`label:text-is("${label}")`) : scope.locator(`label:text-is("${label}")`) }).first(); }
async function fillText(scope, label, value) { const it = scope.locator('.ant-form-item').filter({ has: page.locator(`label[title="${label}"], label:text-is("${label}")`) }).first(); const inp = it.locator('input, textarea').first(); await inp.fill(value); }
async function pick(page, scope, label, text) {
  const it = scope.locator('.ant-form-item').filter({ has: page.locator(`label[title="${label}"], label:text-is("${label}")`) }).first();
  await it.scrollIntoViewIfNeeded(); await it.locator('.ant-select').first().click();
  await page.keyboard.type(text, { delay: 20 });
  await page.waitForTimeout(250);
  await page.locator('.ant-select-item-option:visible').filter({ hasText: text }).first().click();
  await page.waitForTimeout(150);
}
module.exports.fillText = fillText; module.exports.pick = pick;
async function saveBar(page, label = /^save/i) {
  // A page can carry several tables, each with its own Save bar: press every enabled one, re-looking after each save.
  let clicked = 0;
  for (let round = 0; round < 12; round++) {
    const vis = page.locator('button:visible').filter({ hasText: label });
    const n = await vis.count();
    let did = false;
    for (let i = 0; i < n; i++) { const el = vis.nth(i); if (await el.isEnabled()) { await el.click(); await page.waitForTimeout(1200); clicked++; did = true; break; } }
    if (!did) break;
  }
  if (clicked === 0) console.log('  (no enabled Save button)');
  return clicked > 0;
}
async function deptPick(page, scope, path) { // path: ['Max Biocare Vietnam','Marketing Execution Team']
  await scope.click(); await page.waitForTimeout(500);
  for (const p of path) { await page.locator('.ant-popover:visible, .ant-select-dropdown:visible').getByText(p, { exact: true }).first().click(); await page.waitForTimeout(450); }
}
module.exports.saveBar = saveBar; module.exports.deptPick = deptPick;
// Nominate the three signers of a gate / phase sign-off block (as the Lead).
async function nominate(page, sectionSel, names) {
  const sec = page.locator(sectionSel);
  const sels = sec.locator('.ant-select');
  for (let i = 0; i < names.length; i++) {
    await sels.nth(i).click(); await page.keyboard.type(names[i], { delay: 20 }); await page.waitForTimeout(300);
    await page.locator('.ant-select-item-option:visible').filter({ hasText: names[i] }).first().click(); await page.waitForTimeout(900);
  }
}
module.exports.nominate = nominate;
const { load, code } = require('./totp.cjs');
// Sign a gate / phase block as the person who is logged in: choose the decision, comment, current authenticator code, sign.
async function signAs(page, email, { decision = 'Proceed', comment = '' } = {}) {
  await page.getByRole('button', { name: /review & sign/i }).first().click(); await page.waitForTimeout(1500);
  const dlg = page.locator('[role=dialog]').last();
  await dlg.getByRole('radio', { name: decision, exact: true }).check({ force: true }).catch(async () => { await dlg.locator('label').filter({ hasText: new RegExp('^' + decision + '$') }).first().click(); }); await page.waitForTimeout(250);
  if (comment) await dlg.locator('textarea').first().fill(comment);
  const secret = load()[email];
  // codes roll every 30 s: if it is about to roll, wait for the next one
  if (Date.now() % 30000 > 26000) await page.waitForTimeout(5000);
  await dlg.getByPlaceholder(/0 0 0 0 0 0|000000|\d \d \d/).first().fill(code(secret)).catch(async () => { await dlg.locator('input').last().fill(code(secret)); });
  await dlg.getByRole('button', { name: /verify and sign/i }).click(); await page.waitForTimeout(2500);
}
module.exports.signAs = signAs;
// What the page says is still blocking the gate: the readiness panel's open items (label + sub-line), as a user reads it.
async function blockers(page) {
  const panel = page.locator('aside, .gr-panel, [class*="readiness"]').filter({ hasText: /readiness/i }).first();
  return (await panel.innerText().catch(() => '')).replace(/\n+/g, ' | ');
}
module.exports.blockers = blockers;
// ---- generic drawer filler: every labelled control in the open drawer, by label, with a value from `values` or a sensible default
const NEG = /not started|pending|draft|^select|^none$|unknown|blocked|not approved|^no$|^n\/a$|not applicable|needs review|in progress|under review/i;
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
async function fillDrawer(page, dlg, values = {}, opts = {}) {
  const labels = dlg.locator('label');
  const n = await labels.count();
  const filled = [];
  for (let i = 0; i < n; i++) {
    const lab = labels.nth(i);
    if (!(await lab.isVisible())) continue;
    if (!(await lab.isVisible())) continue;
    if (!(await lab.isVisible())) continue;
    const text = ((await lab.locator('.rt-label, .as-label, .au-field-label, span').first().innerText().catch(() => '')) || (await lab.innerText())).split('\n')[0].replace(/\s*\*\s*$/, '').replace(/\s+G\d+$/, '').trim();
    if (!text) continue;
    const want = Object.prototype.hasOwnProperty.call(values, text) ? values[text] : undefined;
    const sel = lab.locator('.ant-select:not(.ant-select-disabled)').first();
    const pic = lab.locator('.ant-picker:not(.ant-picker-disabled)').first();
    const ta = lab.locator('textarea:not([disabled])').first();
    const inp = lab.locator('input.ant-input:not([disabled]):not([readonly]), input[type=text]:not([disabled]):not([readonly]):not(.ant-select-selection-search-input)').first();
    try {
      if (await sel.count()) {
        const cur = (await sel.innerText().catch(() => '')).trim();
        if (cur && !NEG.test(cur) && want === undefined) continue;
        await sel.click(); await page.waitForTimeout(250);
        const opts_ = page.locator('.ant-select-item-option:visible');
        const texts = await opts_.allInnerTexts();
        let idx = -1;
        if (want !== undefined) idx = texts.findIndex((t) => t.split('\n')[0].trim() === want || t.includes(want));
        if (idx < 0) idx = texts.findIndex((t) => !NEG.test(t.split('\n')[0].trim()));
        if (idx < 0) idx = 0;
        if (texts.length === 0) { await page.keyboard.press('Tab'); continue; }
        await opts_.nth(idx).click(); await page.waitForTimeout(200);
        filled.push(text + '=' + texts[idx].split('\n')[0]);
      } else if (await pic.count()) {
        const v = (await pic.locator('input').first().inputValue().catch(() => ''));
        if (v && want === undefined) continue;
        const input = pic.locator('input').first();
        await input.click(); await input.fill(want ?? new Date().toISOString().slice(0, 10)); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
        filled.push(text + '=date');
      } else if (await ta.count()) {
        const v = await ta.inputValue();
        if (v && want === undefined) continue;
        await ta.fill(want ?? `${text}: recorded for the Daily Shield SPF50 Face Fluid project.`); filled.push(text);
      } else if (await inp.count()) {
        const v = await inp.inputValue();
        if (v && want === undefined) continue;
        const dflt = /link|url|reference|evidence|folder|report/i.test(text) ? `https://sharepoint.example/mbc-2026-101/${slug(text)}` : /version/i.test(text) ? 'v1.0' : /date/i.test(text) ? new Date().toISOString().slice(0, 10) : /initials/i.test(text) ? 'CH' : `${text}: Daily Shield SPF50`;
        await inp.fill(want ?? dflt); filled.push(text);
      }
    } catch (e) { if (opts.verbose) console.log('  could not fill', text, String(e).slice(0, 80)); }
  }
  return filled;
}
// "Record as me" buttons inside the drawer (self-attested fields)
async function recordAsMe(dlg) { const b = dlg.getByRole('button', { name: /record as me/i }); for (let i = 0; i < await b.count(); i++) await b.first().click().catch(() => {}); }
module.exports.fillDrawer = fillDrawer; module.exports.recordAsMe = recordAsMe;
// Fill a drawer that is split into tabs: every tab in turn.
async function fillTabs(page, dlg, values = {}, opts = {}) {
  const tabs = dlg.locator('[role=tab]:visible');
  const n = await tabs.count();
  const out = [];
  if (n === 0) return fillDrawer(page, dlg, values, opts);
  for (let i = 0; i < n; i++) { await tabs.nth(i).click(); await page.waitForTimeout(350); out.push(...(await fillDrawer(page, dlg, values, opts))); }
  return out;
}
module.exports.fillTabs = fillTabs;
// Register / phase closing signature: "Sign as me" -> review -> Continue to sign -> authenticator code -> sign.
async function signRegister(page, email, buttonName = /sign as me/i) {
  const b = page.getByRole('button', { name: buttonName }).first();
  if (!(await b.count())) return false;
  await b.click(); await page.waitForTimeout(1500);
  const dlg = page.locator('[role=dialog]').last();
  await dlg.getByRole('button', { name: /continue to sign/i }).click(); await page.waitForTimeout(900);
  const secret = load()[email];
  if (Date.now() % 30000 > 26000) await page.waitForTimeout(5000);
  const input = dlg.locator('input').last();
  await input.fill(code(secret));
  await dlg.locator('button').filter({ hasText: /sign|verify|confirm/i }).filter({ hasNotText: /continue|cancel/i }).last().click(); await page.waitForTimeout(2200);
  return true;
}
module.exports.signRegister = signRegister;
