# 软著官网登记填报助手（R11）

中国版权保护中心 R11 软件著作权登记表单的**机械填报**工具：配置一次基础信息，之后每个软件只需维护一份资料模板，即可快速把真实材料填到官网、上传明文 PDF，并停在确认页由本人提交。

> ⚠️ **合规声明（务必先读）**：本工具只做「搬运真实资料 + 填表 + 格式转换」，**不生成/改写软件功能描述、不生成源码或文档、不代签、不代抄、不点最终「确认填报」**。
> 依据中国版权保护中心 2026-03-15 新规：功能描述须 500–1300 字且来自真实研发；签章页须经办人用黑色中性笔**亲笔手抄承诺**（含"未使用 AI 开发编写代码、撰写文档或生成登记申请材料"）、本人签名、手写身份证号、盖红章。违规会被人工复核甚至列入失信名单。请用真实材料、由本人完成最终提交与签章。

## 能做什么

- 首次配置向导：一次性录入账号类型、Chrome 路径、证书邮寄地址
- 真人登录保存登录态（脚本不接触密码，滑块由本人拖）
- 自动维护账号的默认邮寄地址（省市区三级联动）
- 把真实 docx 材料转成明文 PDF（绕开 Word 导出被企业加密的问题）
- 机械填报官网 Step2–Step4 并上传两份 PDF，Step5 停手
- 内置数据预检（功能描述字数、行数、证件号、PDF 明文校验）

## 不能做什么（设计红线）

- 不写功能描述、不写技术特点、不生成任何申请材料
- 不下载浏览器：仅复用系统已安装的 Chrome（`playwright-core` + `channel: chrome`）
- 不点「确认填报」、不代签章、不代提交

## 环境要求

- **Node.js ≥ 18**
- **Google Chrome**（系统已安装；Windows/Mac/Linux 均可，自动探测）
- **Python 3 + python-docx**（仅生成 PDF 时需要：`pip install python-docx`）
- 已实名、可登录版权中心 R11 的机构/代理人账号

## 快速开始

```bash
# 0) 安装依赖（不会下载浏览器）
npm install

# 1) 首次配置（生成 config/app.config.json 与 data/application.json）
npm run setup

# 2) 本人登录并拖滑块（保存登录态）
npm run auth

# 3) 首次或地址变更：维护证书邮寄地址
node scripts/save_address.js --no-save   # 先试填看截图
npm run address                          # 核对无误后保存

# 4) 准备材料：把 源程序.docx、用户操作手册.docx 放进 materials/
# 5) 填写 data/application.json（软件名、版本、功能描述取真实材料原文……）

# 6) 生成明文 PDF（回填路径到 application.json）
npm run pdf

# 7) 预检 → 填报到确认页停手
npm run fill:dry
npm run fill
```

到达确认页后浏览器窗口会保持打开，请本人逐项核对并手动点击「确认填报」，随后打印签章页完成手抄承诺、签名、身份证号与盖章。

## 目录结构

```
.
├── config/
│   ├── app.config.example.json   # 基础配置模板（脱敏）
│   └── app.config.json           # 你的配置（gitignore，不上传）
├── data/
│   ├── application.example.json  # 软件资料模板（脱敏）
│   └── application.json          # 你的业务数据（gitignore，不上传）
├── materials/                    # 源程序.docx / 用户操作手册.docx（gitignore）
├── output/                       # PDF 与截图（gitignore）
├── scripts/
│   ├── setup.js                  # 首次配置向导
│   ├── refresh_auth.js           # 真人登录保存登录态
│   ├── save_address.js           # 维护默认邮寄地址
│   ├── build_plain_pdf.py        # docx → 明文 PDF
│   ├── fill_form.js              # 机械填报 + Step5 停手
│   └── lib/common.js             # 公共工具
└── docs/
    ├── COMPLIANCE.md             # 合规红线
    ├── FIELDS.md                 # 字段说明
    └── TROUBLESHOOTING.md        # 常见问题
```

## 隐私与安全

- `config/auth_cc.json`（登录态）、`application.json`（真实身份/公司数据）、`materials/`、`output/` 均已在 `.gitignore` 中，**不会随仓库上传**。
- 登录态等同于账号密码，请勿提交或分享。
- 本仓库不含任何真实的姓名、身份证号、手机号、公司名称或统一社会信用代码。

## 许可

MIT License。使用本工具产生的申请内容由使用者自行负责，请确保全部基于真实研发材料并由本人提交。
