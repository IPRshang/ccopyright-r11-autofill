/**
 * fill_form.js 的辅助函数：预检、输入、翻页、勾选、日期、截图。
 */
const path = require('path');
const fs = require('fs');
const C = require('./common');
const { log, sleep, clickText, typeInto, resolve } = C;

function precheck(cfg, DATA) {
  const issues = [];
  const SW = DATA.software || {};
  const CR = DATA.creator || {};
  const OW = DATA.copyrightOwner || {};
  const DOC = DATA.documents || {};
  const mf = (SW.mainFunction && SW.mainFunction.text) || '';
  const len = mf.replace(/\s/g, '').length;
  const need = (v, label) => { if (!v || /^⚠️|^请填写/.test(String(v))) issues.push(label + ' 未填写'); };
  need(SW.name, '软件全称');
  need(SW.devCompleteDate, '开发完成日期');
  need(SW.sourceLinesClaimed, '源程序总行数');
  need(CR.name, '创作人姓名');
  need(CR.idNo, '创作人身份证号');
  need(CR.mobile, '创作人手机号');
  need(OW.name, '著作权人名称');
  need(OW.idNo, '统一社会信用代码');
  if (len < 500 || len > 1300) issues.push(`软件主要功能 ${len} 字，不在 500–1300 区间`);
  for (const k of ['sourceProgramPdf', 'userManualPdf']) {
    const f = DOC[k];
    if (!f || /^⚠️/.test(String(f))) { issues.push(`PDF 未配置：${k}`); continue; }
    const full = resolve(f);
    if (!fs.existsSync(full)) issues.push(`PDF 不存在：${full}`);
    else if (fs.readFileSync(full).slice(0, 4).toString() !== '%PDF') issues.push(`PDF 非明文：${full}`);
  }
  if (issues.length) {
    log('===== 预检未通过 =====');
    issues.forEach((x, i) => log(`  ${i + 1}. ${x}`));
    return false;
  }
  log('===== 预检通过 =====');
  log(`  软件：${SW.name} ${SW.version || ''} | 创作人：${CR.name} | 权利人：${OW.name}`);
  log(`  主要功能：${len} 字 | 源程序：${SW.sourceLinesClaimed} 行`);
  return true;
}

async function fillInput(p, key, value) {
  const el = p.locator(`input[type="text"]:not([disabled])[placeholder*="${key}"]`).first();
  if (await el.count()) { await typeInto(el, value); return true; }
  return false;
}

async function nextStep(p, expect) {
  if (!await clickText(p, '下一步')) { log('  未找到「下一步」按钮'); return ''; }
  await sleep(3000);
  const h = (p.url().split('#')[1] || '').replace(/^\//, '');
  log(`  下一步 → ${h || '(无hash)'}`, h === expect ? '✓' : `⚠ 预期 ${expect}`);
  return h;
}

async function checkByValue(p, value, type = 'checkbox') {
  const ok = await p.evaluate(({ value, type }) => {
    const el = Array.from(document.querySelectorAll(`input[type="${type}"]`)).find(x => x.value === value);
    if (!el) return false;
    if (el.checked) return true;
    (el.closest('label') || el).click();
    return true;
  }, { value, type });
  await sleep(250);
  return ok;
}

async function pickDate(p, value) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value || ''));
  if (!m) { log('  日期格式无法识别：' + value); return false; }
  const [, y, mo, d] = m;
  const input = p.locator('input[placeholder="请选择日期"]').first();
  if (!await input.count()) return false;
  await input.click(); await sleep(700);
  const dp = () => p.locator('.datePicker').first();
  async function choose(idx, val) {
    const sel = dp().locator('.datePickerSelect').nth(idx);
    if (!await sel.count()) return false;
    const current = (await sel.locator('.datePickerSelectText').innerText().catch(() => '')).trim();
    if (current.replace(/\D/g, '') === String(parseInt(val, 10))) return true;
    await sel.locator('.datePickerSelectText').click(); await sleep(400);
    const item = sel.locator('.datePickerSelectMenu .menu[value="' + val + '"]').first();
    if (!await item.count()) return false;
    await item.click(); await sleep(700);
    return true;
  }
  await choose(0, y);
  await choose(1, String(parseInt(mo, 10)));
  const day = dp().locator('.datepicker-body td:not(.disabled) span').filter({ hasText: new RegExp('^' + parseInt(d, 10) + '$') }).first();
  if (!await day.count()) { log('  日历中未找到日期 ' + value); return false; }
  await day.click(); await sleep(600);
  log('  已选开发完成日期：' + (await input.inputValue().catch(() => '') || value));
  return true;
}

async function shot(p, name, outDir) {
  await p.screenshot({ path: path.join(outDir, name), fullPage: true }).catch(() => {});
}

module.exports = { precheck, fillInput, nextStep, checkByValue, pickDate, shot };
