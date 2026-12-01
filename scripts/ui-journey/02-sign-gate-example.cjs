const { open, go, shot, signAs } = require('./lib.cjs');
const cast = require('./cast.cjs');
const P = 'MBC-2026-101';
(async () => {
  for (const [name, decision, comment] of [['Tuan', 'Proceed', ''], ['Lani', 'Proceed', ''], ['Nguyen', 'Proceed', 'Request and first screening accepted.']]) {
    const { browser, page } = await open(cast.emails[name]);
    await go(page, `/projects/${P}/phase/1?gate=SG01`);
    await page.locator('#sec-gate-signoff').scrollIntoViewIfNeeded();
    try { await signAs(page, cast.emails[name], { decision, comment }); } catch (e) { console.log(name, 'sign failed', String(e).slice(0, 200)); await shot(page, '37-sign-fail-' + name); }
    await go(page, `/projects/${P}/phase/1?gate=SG01`);
    await shot(page, '38-after-' + name, '#sec-gate-signoff');
    console.log(name, (await page.locator('#sec-gate-signoff').innerText()).replace(/\n+/g, ' | ').slice(0, 300));
    await browser.close();
  }
})();
