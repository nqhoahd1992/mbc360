const { open, go, shot, pick } = require('./lib.cjs');
const cast = require('./cast.cjs');
(async () => {
  const { browser, page } = await open(cast.emails.Chris);
  await go(page, '/projects');
  await page.getByRole('button', { name: /new project|create/i }).first().click(); await page.waitForTimeout(800);
  const dlg = page.locator('[role=dialog]').last();
  const text = async (label, v) => dlg.locator('.ant-form-item').filter({ has: page.locator(`label[title="${label}"], label:text-is("${label}")`) }).first().locator('input').first().fill(v);
  await text('Project ID', 'MBC-2026-101');
  await text('Product Code', 'DAY-SPF50');
  await text('Product / SKU', 'Daily Shield SPF50 Face Fluid 50 ml');
  await text('Product Group', 'Sun care');
  await pick(page, dlg, 'Project Lead', 'Chris');
  await dlg.locator('input[placeholder^="Choose a department"]').click(); await page.waitForTimeout(500); await page.getByText('Max Biocare Vietnam', { exact: true }).click(); await page.waitForTimeout(500); await page.locator('.ant-popover').getByText('Regulatory Affairs', { exact: true }).click(); await page.waitForTimeout(400);
  await text('Brand / Customer', 'MaxBiocare Derma');
  const date = dlg.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Target launch date")') }).first().locator('input').first();
  await date.click(); await date.fill('2027-06-30'); await page.keyboard.press('Enter');
  // markets (multi-select)
  const mk = dlg.locator('.ant-form-item').filter({ has: page.locator('label:text-is("Countries / Markets")') }).first();
  await mk.locator('.ant-select').first().click();
  for (const m of ['Vietnam', 'Australia']) { await page.keyboard.type(m, { delay: 20 }); await page.waitForTimeout(250); await page.locator('.ant-select-item-option:visible').filter({ hasText: m }).first().click(); await page.waitForTimeout(150); }
  await dlg.getByText('Project identification', { exact: true }).click();
  for (const [label, who] of [...Object.entries(cast.areas), ...Object.entries(cast.functions)]) {
    try { await pick(page, dlg, label, who); } catch (e) { console.log('FAILED to pick', label, who, String(e).slice(0, 80)); }
  }
  await shot(page, '03-create-filled');
  await dlg.getByRole('button', { name: /^create$/i }).click();
  await page.waitForTimeout(2500);
  await shot(page, '04-after-create');
  console.log('url', page.url());
  await browser.close();
})();
