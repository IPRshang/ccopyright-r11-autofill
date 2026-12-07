/**
 * 公共工具：配置加载、路径解析、系统 Chrome 探测、浏览器启动、日志、截图。
 * 设计目标：不下载任何浏览器；只复用系统已安装的 Chrome。
 */
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');
const log = (...a) => console.log(new Date().toLocaleTimeString('zh-CN', { hour12: false }), ...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** 解析相对路径（相对仓库根目录）或绝对路径 */
function resolve(p) {
  if (!p) return p;
  return path.isAbsolute(p) ? p : path.resolve(ROOT, p);
}

/** 加载配置；不存在则提示先跑 setup */
function loadConfig() {
  const p = resolve('config/app.config.json');
  if (!fs.existsSync(p)) {
    throw new Error('缺少 config/app.config.json，请先运行：npm run setup（或复制 config/app.config.example.json 并填写）');
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

/** 加载业务数据 */
function loadData(cfg) {
  const p = resolve((cfg.paths && cfg.paths.dataFile) || 'data/application.json');
  if (!fs.existsSync(p)) {
    throw new Error('缺少业务数据文件 ' + p + '，请先复制 data/application.example.json 为 application.json 并填写');
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

/** 系统 Chrome 候选路径（跨平台） */
const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Google\\Chrome\\Application\\chrome.exe') : '',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

/** 找到系统 Chrome：优先配置，其次 channel 自动探测，最后候选路径 */
function findChrome(cfg) {
  const configured = cfg.browser && cfg.browser.chromePath;
  if (configured && fs.existsSync(configured)) return configured;
  for (const c of CHROME_CANDIDATES) if (fs.existsSync(c)) return c;
  return null; // 交给 playwright 的 channel:'chrome' 自动探测
}

/** 启动浏览器：优先系统 Chrome 可执行文件；否则用 channel:'chrome'。绝不下载浏览器。 */
async function launchBrowser(cfg, playwright) {
  const { chromium } = playwright;
  const exe = findChrome(cfg);
  const opts = {
    headless: !!(cfg.browser && cfg.browser.headless),
    args: ['--no-sandbox', '--ignore-certificate-errors'],
    ignoreDefaultArgs: ['--enable-automation'],
  };
  if (exe) opts.executablePath = exe;
  else opts.channel = 'chrome';
  return chromium.launch(opts);
}

/** 加载 playwright-core：先本地依赖，再给出清晰安装提示 */
function loadPlaywright() {
  try { return require('playwright-core'); }
  catch (e) {
    throw new Error('缺少 playwright-core，请在仓库根目录执行：npm install（本工具不会下载浏览器）');
  }
}

async function bodyText(p) {
  for (let i = 0; i < 8; i++) {
    try { return await p.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ')); }
    catch (e) { await sleep(700); }
  }
  return '';
}

async function clickText(p, text, exact = true) {
  const el = p.getByText(text, { exact }).first();
  if (await el.count() && await el.isVisible().catch(() => false)) { await el.click(); return true; }
  return false;
}

async function typeInto(el, value) {
  await el.click(); await el.press('Control+a'); await el.press('Backspace');
  if (value && value.length) await el.pressSequentially(String(value), { delay: 8 });
  await el.press('Tab');
}

module.exports = {
  ROOT, log, sleep, resolve, loadConfig, loadData,
  findChrome, launchBrowser, loadPlaywright,
  bodyText, clickText, typeInto, CHROME_CANDIDATES,
};
