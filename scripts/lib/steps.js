/**
 * Step2–Step4 各步填报细节（接收 page / 配置 / 数据 / 输出目录）。
 */
const C = require('./common');
const H = require('./fill_helpers');
const { log, sleep, clickText, typeInto, resolve } = C;
const { fillInput, nextStep, checkByValue, pickDate, shot } = H;

async function step2(p, cfg, SW, OUT) {
  log('\n[Step2] 软件申请信息');
  await p.goto(cfg.site.r11 + '/application', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(2000);
  await fillInput(p, '软件全称', SW.name);
  await fillInput(p, '版本号', SW.version || 'V1.0');
  await shot(p, 'step2.png', OUT);
  return await nextStep(p, 'development') === 'development';
}

async function step3(p, cfg, SW, DEF, OUT) {
  log('\n[Step3] 软件开发信息');
  if (await clickText(p, '请选择软件分类')) { await sleep(600); await clickText(p, SW.category || DEF.category || '应用软件'); }
  for (const t of [DEF.devMode || '原创', DEF.devType || '单独开发', DEF.publishStatus || '未发表']) {
    const lab = p.locator('label.hd-radio-button').filter({ hasText: t }).first();
    if (await lab.count()) await lab.click();
  }
  await pickDate(p, SW.devCompleteDate);
  if (/请先保存每一项|请先保存该项/.test(await C.bodyText(p))) {
    const save = p.getByText('保存', { exact: true }).first();
    if (await save.count() && await save.isVisible().catch(() => false)) { await save.click(); await sleep(1200); }
  }
  await shot(p, 'step3.png', OUT);
  return await nextStep(p, 'features') === 'features';
}

async function step4(p, cfg, SW, DOC, DEF, OUT) {
  log('\n[Step4] 软件功能与特点');
  const tas = p.locator('textarea:not([disabled])');
  const cnt = await tas.count();
  log('  文本域数量：', cnt);
  const langs = SW.languages || DEF.languages || [];
  const values = [SW.devHardware, SW.runHardware, SW.devOs, SW.devTools, SW.runPlatform,
    SW.runSupport, '', SW.devPurpose, SW.field, SW.mainFunction.text,
    (SW.techFeature && SW.techFeature.detail) || ''];
  for (let i = 0; i < Math.min(values.length, cnt); i++) await typeInto(tas.nth(i), values[i]);
  const lineInput = p.locator('input[type="text"]:not([disabled])').first();
  if (await lineInput.count()) await typeInto(lineInput, SW.sourceLinesClaimed);
  for (const lang of langs) await checkByValue(p, lang, 'checkbox');
  await checkByValue((SW.techFeature && SW.techFeature.category) || DEF.techFeatureCategory || '物联网软件', 'checkbox');
  const normalRadios = await p.locator('input[type="radio"][value="NORMAL"]').count();
  for (let i = 0; i < normalRadios; i++) {
    await p.evaluate(idx => {
      const el = document.querySelectorAll('input[type="radio"][value="NORMAL"]')[idx];
      if (el && !el.checked) (el.closest('label') || el).click();
    }, i);
  }
  await sleep(300);
  const files = p.locator('input.hdUpload-inputFile');
  const fileCnt = await files.count();
  log('  上传控件数量：', fileCnt);
  if (fileCnt >= 2) {
    await files.nth(0).setInputFiles(resolve(DOC.sourceProgramPdf)); await sleep(1500);
    await files.nth(1).setInputFiles(resolve(DOC.userManualPdf)); await sleep(1500);
    log('  ✓ 已上传源程序PDF + 用户手册PDF');
  }
  await shot(p, 'step4.png', OUT);
  return await nextStep(p, 'confirm') === 'confirm';
}

module.exports = { step2, step3, step4 };
