/**
 * 刷新中国版权保护中心登录态。
 * 只打开系统 Chrome 并等待本人完成登录（机构/管理员 → 密码 → 滑块），成功后保存登录态。
 * 脚本不读取、不保存、不转述任何密码；滑块必须真人拖动。
 */
const fs = require('fs');
const C = require('./lib/common');
const { log, sleep, resolve, loadConfig, loadPlaywright, launchBrowser, bodyText } = C;

(async () => {
  const cfg = loadConfig();
  const authFile = resolve(cfg.paths.authFile);
  const PW = loadPlaywright();
  const browser = await launchBrowser(cfg, PW);
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'zh-CN', ignoreHTTPSErrors: true });
  const p = await ctx.newPage();
  try {
    await p.goto(cfg.site.home, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.bringToFront();
    log('>>> 请在 Chrome 窗口手动登录（机构 → 管理员 → 密码 → 拖滑块）<<<');
    let ok = false;
    for (let i = 0; i < 180; i++) {
      await sleep(2000);
      const t = await bodyText(p);
      const logged = t.includes('用户中心') && !t.includes('请输入用户名/手机号/邮箱') && !/login/i.test(p.url());
      if (logged) { ok = true; log('检测到登录成功（用户中心）'); break; }
      if (i % 15 === 0) { log('等待人工登录…', i * 2, 's'); await p.bringToFront().catch(() => {}); }
    }
    if (!ok) { log('等待超时，未保存登录态'); return; }
    fs.mkdirSync(require('path').dirname(authFile), { recursive: true });
    await ctx.storageState({ path: authFile });
    log('登录态已保存到', authFile);
  } catch (e) {
    log('ERR', e.stack || e.message);
  } finally {
    await browser.close();
  }
})();
