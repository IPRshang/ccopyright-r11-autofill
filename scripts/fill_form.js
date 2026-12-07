/**
 * 中国版权保护中心 R11 软著登记表单 —— 机械填报助手（通用版主流程）
 * 只做：读 data/application.json 真实资料 → 机械填表 → 上传PDF → 停在确认页。
 * 绝不做：改写功能描述、生成源码/文档、代签、代抄、点最终「确认填报」。
 * 用法：npm run fill:dry（预检） / npm run fill（填报）
 */
const path = require('path');
const fs = require('fs');
const C = require('./lib/common');
const H = require('./lib/fill_helpers');
const S = require('./lib/steps');
const { log, sleep, resolve, loadConfig, loadData, loadPlaywright, launchBrowser, bodyText, clickText } = C;
const { precheck, shot } = H;
const DRY = process.argv.includes('--dry-run');

let reachedConfirm = false;

async function run() {
  const cfg = loadConfig();
  const DATA = loadData(cfg);
  if (!precheck(cfg, DATA)) return;
  const SW = DATA.software, DOC = DATA.documents;
  const DEF = cfg.defaults || {};
  const OUT = resolve(cfg.paths.outputDir);
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

  if (DRY) {
    log('\n[dry-run] Step2 申请信息 → Step3 开发信息 → Step4 功能特点+上传PDF → Step5 停手');
    log('  上传：', path.basename(DOC.sourceProgramPdf), '|', path.basename(DOC.userManualPdf));
    log('  最终提交：脚本绝不点击，由用户本人完成');
    return;
  }
  const authFile = resolve(cfg.paths.authFile);
  if (!fs.existsSync(authFile)) { log('缺少登录态 ' + authFile + '，请先 npm run auth'); return; }

  const browser = await launchBrowser(cfg, loadPlaywright());
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'zh-CN',
    ignoreHTTPSErrors: true, storageState: authFile });
  const p = await ctx.newPage();
  try {
    await p.goto(cfg.site.r11 + '/identity', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await sleep(2500);
    let loggedIn = false;
    for (let i = 0; i < 12; i++) {
      if ((await bodyText(p)).includes('用户中心')) { loggedIn = true; break; }
      await sleep(1000);
    }
    if (!loggedIn) { log('登录态失效，请重新运行 npm run auth'); return; }
    if (await clickText(p, cfg.account.entryRole || '我是申请人')) await sleep(1800);

    if (!await S.step2(p, cfg, SW, OUT)) { await shot(p, 'step2_blocked.png', OUT); return; }
    if (!await S.step3(p, cfg, SW, DEF, OUT)) { await shot(p, 'step3_blocked.png', OUT); return; }
    if (!await S.step4(p, cfg, SW, DOC, DEF, OUT)) { await shot(p, 'step4_blocked.png', OUT); return; }

    reachedConfirm = true;
    await shot(p, 'step5_confirm.png', OUT);
    log('\n[Step5] 确认信息 —— 最终停手点');
    log('  ★ 脚本绝不点击「确认填报」。请本人逐项核对后手动提交。');
    log('  ★ 草稿箱看不到本次填报是正常的：点「确认填报」后官网才会生成记录。');
    log('  ★ 之后打印签章页：亲笔手抄承诺 + 签名 + 手写身份证号 + 盖红章。');
  } catch (e) {
    log('ERR', e.stack || e.message);
    await shot(p, 'error.png', OUT);
  } finally {
    await ctx.storageState({ path: authFile }).catch(() => {});
    if (reachedConfirm) {
      log('\n[保持打开] 本人核对并手动提交后，再自行关闭窗口。');
      await new Promise(() => {});
    } else {
      log('\n未到确认页，脚本结束并关闭浏览器。');
      await browser.close();
    }
  }
}

run().catch(e => { log('FATAL', e.stack || e.message); process.exit(1); });
