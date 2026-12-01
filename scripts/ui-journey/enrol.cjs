const { open, go, shot } = require('./lib.cjs');
const cast = require('./cast.cjs');
const { load, save, code } = require('./totp.cjs');
(async () => {
  const who = process.argv.slice(2);
  for (const name of who) {
    const email = cast.emails[name];
    const { browser, page } = await open(email);
    await go(page, '/account');
    // signature
    if (await page.getByRole('button', { name: /draw signature/i }).count()) {
      await page.getByRole('button', { name: /draw signature/i }).click(); await page.waitForTimeout(700);
      const cv = page.locator('[role=dialog]').last().locator('canvas').first(); const bb = await cv.boundingBox();
      await page.mouse.move(bb.x + 40, bb.y + 80); await page.mouse.down();
      for (let i = 0; i < 40; i++) await page.mouse.move(bb.x + 40 + i * 8, bb.y + 80 + Math.sin(i / 2.5) * 30 + (name.length % 5) * 3);
      await page.mouse.up();
      await page.locator('[role=dialog]').last().getByRole('button', { name: /^save$/i }).click(); await page.waitForTimeout(1200);
    }
    // authenticator
    const secrets = load();
    if (await page.getByRole('button', { name: /set up authenticator/i }).count()) {
      await page.getByRole('button', { name: /set up authenticator/i }).click(); await page.waitForTimeout(1500);
      const keyText = await page.locator('code, .ant-typography code').filter({ hasText: /^[A-Z2-7 ]{20,}/ }).first().innerText();
      const secret = keyText.replace(/\s/g, '');
      await page.getByPlaceholder(/0 0 0 0 0 0|000000/).first().fill(code(secret));
      await page.getByRole('button', { name: /^activate$/i }).click(); await page.waitForTimeout(1500);
      secrets[email] = secret; save(secrets);
    }
    await shot(page, '35-account-' + name);
    console.log(name, 'signature+authenticator:', (await page.locator('text=Not set up').count()) === 0 ? 'ok' : 'check', 'secret saved:', !!load()[email]);
    await browser.close();
  }
})();
