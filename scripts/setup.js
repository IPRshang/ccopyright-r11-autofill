/**
 * 首次配置向导：交互式生成 config/app.config.json 与 data/application.json。
 * 之后每次使用只需维护 data/application.json（每个软件一份）。
 *
 * 用法：npm run setup
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const C = require('./lib/common');
const { ROOT, log, resolve, findChrome } = C;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(r => rl.question(q, a => r(a.trim())));

async function main() {
  log('===== 软著官网填报助手 · 首次配置向导 =====');
  log('说明：配置只保存在本机，全部被 .gitignore 忽略，不会上传。');
  log('      软件主要功能等内容请从真实研发材料复制，本向导不生成任何内容。\n');

  const cfgPath = resolve('config/app.config.json');
  const appExample = resolve('config/app.config.example.json');
  if (fs.existsSync(cfgPath)) {
    const ans = await ask('config/app.config.json 已存在，重新配置会覆盖它。继续？(y/N) ');
    if (!/^y$/i.test(ans)) { log('已取消'); rl.close(); return; }
  }

  const cfg = JSON.parse(fs.readFileSync(appExample, 'utf8'));
  delete cfg['_说明']; delete cfg['_填写提示'];

  // Chrome 路径
  const detected = findChrome(cfg);
  log('检测到系统 Chrome：' + (detected || '未检测到，将使用 channel: chrome 自动探测'));
  const chromeIn = await ask(`Chrome 路径（回车用检测值 ${detected ? '[' + detected + ']' : '[自动探测]'}）：`);
  cfg.browser.chromePath = chromeIn || (detected || '');

  // 账号类型
  const role = await ask('登录身份：申请人机构账号回车默认【我是申请人】，代理人输入 代理人：');
  cfg.account.entryRole = /代理/.test(role) ? '我是代理人' : '我是申请人';

  // 邮寄地址
  log('\n--- 证书邮寄地址（账号管理→地址管理，用 npm run address 自动填）---');
  cfg.contactAddress.receiver = await ask('收件人真实姓名：');
  cfg.contactAddress.company = await ask('收件单位全称：');
  cfg.contactAddress.province = await ask('省份（如 广东，不带“省”）：');
  cfg.contactAddress.city = await ask('城市（如 珠海，不带“市”）：');
  cfg.contactAddress.district = await ask('区县（如 香洲区，带“区”）：');
  cfg.contactAddress.detail = await ask('详细地址（30字以内）：');
  cfg.contactAddress.zip = await ask('6位邮编（必填）：');
  cfg.contactAddress.mobile = await ask('11位手机号：');

  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  log('\n✓ 已生成 config/app.config.json');

  // 业务数据模板
  const dataPath = resolve(cfg.paths.dataFile);
  if (!fs.existsSync(dataPath)) {
    const dataExample = resolve('data/application.example.json');
    fs.mkdirSync(path.dirname(dataPath), { recursive: true });
    fs.copyFileSync(dataExample, dataPath);
    log('✓ 已生成 data/application.json（请按每个软件填写）');
  } else {
    log('· data/application.json 已存在，保持不变');
  }

  log('\n===== 配置完成 =====');
  log('后续流程：');
  log('  1) npm run auth      —— 本人登录并拖滑块，保存登录态');
  log('  2) npm run address   —— 保存证书邮寄地址（首次或地址变更时）');
  log('  3) 填写 data/application.json（软件资料，主要功能取真实材料原文）');
  log('  4) npm run pdf       —— docx 材料转明文 PDF');
  log('  5) npm run fill:dry  —— 数据预检');
  log('  6) npm run fill      —— 填报到确认页停手，本人核对并点「确认填报」');
  rl.close();
}

main().catch(e => { log('ERR', e.message); rl.close(); process.exit(1); });
