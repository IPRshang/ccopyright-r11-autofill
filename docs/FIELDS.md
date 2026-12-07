# 字段说明

## config/app.config.json（基础信息，配置一次）

| 字段 | 说明 |
|---|---|
| `paths.authFile` | 登录态保存路径，默认 `config/auth_cc.json`（gitignore） |
| `paths.dataFile` | 业务数据路径，默认 `data/application.json`（gitignore） |
| `paths.materialDir` | 源 docx 材料目录，默认 `materials/` |
| `paths.outputDir` | PDF 与截图输出目录，默认 `output/` |
| `browser.chromePath` | 系统 Chrome 路径；留空自动探测 |
| `browser.headless` | 是否无头；登录/填报需 `false`（本人要看到窗口） |
| `site.*` | 官网各页面地址，一般无需修改 |
| `account.entryRole` | `我是申请人`（机构账号）或 `我是代理人` |
| `defaults.*` | 分类、原创/单独开发/未发表、编程语言等常规默认值 |
| `contactAddress.*` | 证书邮寄地址；省/市不带"省/市"字，区带"区"字；**邮编必填** |

## data/application.json（每个软件一份）

| 字段 | 说明 |
|---|---|
| `software.name` | 软件全称，不带版本号 |
| `software.version` | 版本号，如 `V1.0` |
| `software.devCompleteDate` | 开发完成日期 `YYYY-MM-DD` |
| `software.devHardware` / `runHardware` | 开发/运行环境（真实内容） |
| `software.devOs` / `devTools` / `runPlatform` / `runSupport` | 开发与运行的技术环境 |
| `software.languages` | 编程语言数组，如 `["C#","Java"]` |
| `software.sourceLinesClaimed` | 源程序总行数（整数，按各源文件"共 N 行"求和） |
| `software.devPurpose` / `field` | 开发目的、面向领域 |
| `software.mainFunction.text` | **功能描述 500–1300 字，取真实材料原文，禁止 AI 代写** |
| `software.mainFunction.source` | 文本来源文件与章节，便于复核 |
| `software.techFeature.category` / `detail` | 软件分类复选项与技术特点（真实内容） |
| `copyrightOwner.*` | 著作权人（须与营业执照一致） |
| `creator.*` | 创作人真实身份信息 |
| `documents.sourceProgramPdf` / `userManualPdf` | 由 `npm run pdf` 自动生成并回填，无需手填 |

## 材料文件

放入 `materials/`：

- `源程序.docx`：正文每行一段；分节标题含"（共 N 行）"便于统计；脚本按 45 行/页拆出前 30 页 + 后 30 页。
- `用户操作手册.docx`：含图片会一并保留；不足 60 页全量提交。

## 输出

`output/` 下生成：明文 PDF、各步骤截图（`step2.png` … `step5_confirm.png`，被拦截时 `stepN_blocked.png`）。
