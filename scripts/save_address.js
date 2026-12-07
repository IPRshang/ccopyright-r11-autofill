/**
 * 维护版权中心账号的证书邮寄地址（账号资料，不涉及申请提交）。
 * 从 config/app.config.json 的 contactAddress 读取；地址三级联动：省 → 市 → 区。
 *
 * 用法：
 *   node scripts/save_address.js --no-save   # 只试填并截图，不保存
 *   node scripts/save_address.js             # 试填无误后保存为默认地址
 */
const path = require('path');
const C = require('./lib/common');
const { log, sleep, resolve, loadConfig, loadPlaywright, launchBrowser, clickText, typeInto } = C;

(async () => {
  const cfg = loadConfig();
  const A = cfg.contactAddress || {};
  const OUT = resolve(cfg.paths.outputDir);
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  const fs = require('fs');

  const PW = loadPlaywright();
  const browser = await launchBrowser(cfg, PW);
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'zh-CN',
    ignoreHTTPSErrors: true, storageState: resolve(cfg.paths.authFile) });
  const p = await ctx.newPage();
  try {
    await p.goto(cfg.site.address, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(3000);
    const body = await p.evaluate(() => document.body.innerText || '');
    if (!body.includes('地址管理')) { log('未登录或页面异常，请先运行 npm run auth'); return; }
    await clickText(p, '+新增地址'); await sleep(1000);

    await typeInto(p.getByPlaceholder('收件人（请填写真实姓名）').first(), A.receiver);
    await typeInto(p.getByPlaceholder('收件单位').first(), A.company);

    // 国家：下拉第一项通常是中国，用键盘选，避免误点页脚文字
    const country = p.getByPlaceholder('请选择国家').first();
    if (await country.count()) {
      await country.click(); await sleep(500);
      await p.keyboard.press('ArrowDown'); await sleep(200);
      await p.keyboard.press('Enter'); await sleep(400);
    }
    // 省市区三级联动
    if (await clickText(p, '无地区信息')) {
      await sleep(700);
      if (A.province) { await clickText(p, A.province); await sleep(900); }
      if (A.city) { await clickText(p, A.city); await sleep(900); }
      if (A.district) { await clickText(p, A.district); await sleep(900); }
    }
    await typeInto(p.getByPlaceholder('详细地址').first(), A.detail);
    await typeInto(p.getByPlaceholder('邮编').first(), A.zip);
    await typeInto(p.getByPlaceholder('请输入手机号码').first(), A.mobile);

    await p.screenshot({ path: path.join(OUT, 'address_filled_preview.png'), fullPage: true }).catch(() => {});
    log('已填写，预览截图：output/address_filled_preview.png；请核对后再保存。');

    if (!process.argv.includes('--no-save')) {
      const save = p.getByText('保存', { exact: true }).first();
      if (await save.count()) { await save.click(); await sleep(2500); log('已点保存'); }
      await p.screenshot({ path: path.join(OUT, 'address_saved.png'), fullPage: true }).catch(() => {});
      const t = await p.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
      log('列表是否已出现地址：', /收件人/.test(t));
    }
  } catch (e) {
    log('ERR', e.stack || e.message);
  } finally {
    await browser.close();
  }
})();
