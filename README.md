<div align="center">

# Antigravity Suite HUD

**谷歌全家桶实时额度面板 × 宋韵美学双模皮肤 × 美化与汉化伴生控制台**

*Official Native MCP App Plugin for Google Antigravity 2.40+ · Zero `app.asar` Modification · Survives Every Official Update*

[![License: MIT](https://img.shields.io/badge/License-MIT-72beb5.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-v2.5.0-dcb76a.svg)](./plugin.json)
[![Antigravity](https://img.shields.io/badge/Antigravity-2.40%2B-5e6ad2.svg)](https://antigravity.google)
[![Audit Gate](https://img.shields.io/badge/Release%20Audit-7%2F7%20PASS-00ca8e.svg)](./scripts/audit_release.mjs)

[简体中文](./README.md) · [English](./README_EN.md) · [宋韵美学 DESIGN.md](./design-system/song-aesthetics.DESIGN.md) · [永久漏洞台账](./references/defect-ledger.md)

</div>

---

## 为什么做这个插件？

1. **多池额度一目了然**：Google AI Ultra / Pro 用户往往同时在用 Antigravity 5h/周滚窗、独立 Gemini API、Google Flow AI 创意积分与 Google Drive 云盘——本插件通过纯官方 MCP App 在左侧全屏、右侧协同边栏和对话内嵌卡里统一实时呈现。
2. **自带东方「宋韵美学」三皮肤实时联动**：内置 **深海精工（Ocean） / 宋韵·夜墨（Night Ink） / 宋韵·宣纸（Xuan Paper）** 三套零外部 CDN 离线主题，通过 `storage` 事件 + 服务端状态持久化实现跨面板实时双向同步，并随仓开源完整的 [`song-aesthetics.DESIGN.md`](./design-system/song-aesthetics.DESIGN.md) 设计规范。
3. **专治第三方美化插件「官方更新后失效」痛点**：在左侧边栏紧邻「谷歌全家桶」的位置提供官方原生 **「美化与汉化控制台」**（不依赖 CDP，哪怕 Antigravity 更新覆盖快捷方式导致美化/汉化暂时失效，这个官方原生入口也永远不会消失），支持 **一键体检并补回快捷方式调试参数**、**8 项安全美化与汉化开关 1.5 秒原子热切换**、**4 项高风险后台防护锁**与 **一键安全模式**。

---

## 实拍预览（100% 离线渲染真实界面）

### 1. 谷歌全家桶实时额度面板（宋韵·夜墨 vs 宋韵·宣纸）

| 宋韵 · 夜墨（松烟暗色 · 汝窑天青 · 泥金 · 朱印） | 宋韵 · 宣纸（澄心堂暖纸 · 墨色 AAA 对比） |
| :---: | :---: |
| ![Suite HUD Song Ink](./assets/screenshots/cockpit-song-ink.png) | ![Suite HUD Song Paper](./assets/screenshots/cockpit-song-paper.png) |

### 2. 紧邻侧边栏「美化与汉化控制台」（全屏三皮肤 + 更新告警态 + 520px 窄边栏）

| 宋韵 · 夜墨（8 开关 2×4 网格） | 宋韵 · 宣纸（全屏明亮模式） |
| :---: | :---: |
| ![Console Song Ink](./assets/screenshots/console-song-ink.png) | ![Console Song Paper](./assets/screenshots/console-song-paper.png) |

| 深海精工 · 官方更新后待修复告警态 | 520px 右侧窄边栏自适应单列模式 |
| :---: | :---: |
| ![Console Ocean Warn](./assets/screenshots/console-ocean-warn.png) | <img src="./assets/screenshots/console-sidepane-520.png" width="260" alt="Sidepane 520px" /> |

---

## 核心特性一览

### A. 谷歌全家桶 (`open_suite_cockpit` / `suite_quota_brief`)
- **Antigravity 双组滚窗实测**：调用官方 `agy usage --json` 自动获取 Gemini 4 与 Claude/GPT 5 小时/周滚窗及重置倒计时（内置 `IS_CLI_CHILD` + `AGY_HUD_NO_BG=1` 熔断守卫，杜绝 `antigravity-cli` 递归派多实例风暴）。
- **静默四池自动同步 (`bin/auto_cloud_sync.mjs`)**：零弹窗、零抢焦点定时刷新 Google Flow 创意积分、Cloud Billing 抵扣金与 Google Drive 容量占用。
- **独立 Gemini API 成本控制与零扣费熔断**：支持 `gemini-helium` / `gemini-4-neon` / `lyria-4` 等最新模型计价、3 档预设切换、本地 JSONL 账本统计，以及可选 `AGY_HUD_API_MODE=free` / `AGY_HUD_PAID_API_DISABLED=1` 零扣费硬拦截模式（自动跳过 Cloud Billing 抓取并锁死付费切换）。
- **顶栏一键直达 Gemini Web**：面板与对话内嵌卡新增 `✦ 开 Gemini` 快捷入口；静默云端同步支持自动探测空闲 CDP 端口、WS 断连即时释放与账单嵌套行去重。
- **本机内存自适应雷达**：自动识别 8/16/32/64 GB 内存档位、磁盘空间与重型桌面进程占用。

### B. 美化与汉化控制台 (`open_beautify_console`)
- **永不丢失的官方原生入口**：以标准 MCP App `global` + `aux_pane` 注册，紧邻「谷歌全家桶」常驻左侧导航栏与右侧 `+` 菜单。
- **官方更新后 1 键自救**：实时检测主程序 `--remote-debugging-port=0` 与 `--remote-debugging-address=127.0.0.1` 双参数、`DevToolsActivePort` 端口、`runtime-pid.json` 后台存活与多处快捷方式状态，更新覆盖快捷方式后一键自动备份原快捷方式并补回双参数。
- **8 项美化与汉化 1.5s 免重启热切换**（配合伴生安全补丁）：极光壁纸与液态毛玻璃 / 全界面中文汉化 / 左下角配额速率卡 / 底部状态胶囊 / 实时思维链卡片 / 80% 自动压缩 / 侧边栏 Office 预览 / 文件右键定位。
- **4 项高风险后台防护锁**：默认锁闭外部子代理桥 (DSH)、免 TUN 代理、飞书/企微机器人与在线自动覆盖更新，并支持 **原子写盘 (`.tmp + renameSync`)** 与损坏 JSON 拒写保护。

### C. 工程化质量门禁与伴生补丁
- **1 秒零 Token 发布门禁** (`node scripts/audit_release.mjs`)：覆盖全部 `.mjs` 与 HTML 内联 `<script type="module">` 语法检查、零隐私/零密钥扫描、跨文件版本号一致性、三面板 `storage` 同步校验、防递归守卫检查、沙箱 stdio MCP 端到端实测与 PowerShell AST 校验。
- **永久漏洞回归台账** ([`references/defect-ledger.md`](./references/defect-ledger.md))：完整记录 `HUD-001` ~ `HUD-012` 真实排坑与防退化护栏。
- **可选伴生安全补丁** ([`companion-patches/agy-beautify-safe-patch/`](./companion-patches/agy-beautify-safe-patch/README.md))：面向独立开源项目 [`hongyanmo/agy-beautify`](https://github.com/hongyanmo/agy-beautify)（MIT）的幂等可靠性与 2.40+ 补词补丁，不搬运上游代码、完全尊重 MIT 署名。

---

## 快速安装（Windows）

> **重要提示 (`HUD-001`)**：Antigravity 插件扫描器会跳过 NTFS 目录联接（Junction / Symlink），因此必须作为**真实目录**安装到 `~/.gemini/config/plugins/antigravity-suite-hud`。下方一键脚本已自动处理。

```powershell
git clone https://github.com/X-zhoushujia/antigravity-suite-hud.git
cd antigravity-suite-hud

# 安装主插件（纯官方原生 MCP App）
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# （可选）如果你已安装上游 hongyanmo/agy-beautify v2.3.2，顺带应用 7 项安全、热同步与执行卡离线汉化伴生补丁：
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -ApplyCompanionPatch
```

安装完成后重启一次 Antigravity（或在 **Customizations → Installed** 中确认启用 `antigravity-suite-hud`），即可在左侧边栏「插件」下看到并排的两个原生入口：**谷歌全家桶** 与 **美化与汉化**。

---

## 可选环境变量配置

所有个人路径、账号与账单链接均已完全解耦，按需在用户环境变量中设置即可（不设也不影响主功能）：

| 环境变量 | 说明 | 默认值 |
| :--- | :--- | :--- |
| `AGY_HUD_ACCOUNT` | 面板顶部展示的账号标识 | `Google AI Ultra` |
| `AGY_HUD_BILLING_URL` | Google Cloud Billing 赠金页直达 URL（用于自动巡检） | `https://console.cloud.google.com/billing` |
| `AGY_HUD_BROWSER_PROFILE` | Flow / Cloud Billing 静默巡检复用的浏览器 Profile 目录 | `%LOCALAPPDATA%\agy-suite-hud-browser-profile` |
| `AGY_HUD_LEDGER_PATH` | 本地 Gemini API 调用记账 `.jsonl` 路径 | `~/.gemini/antigravity/plugin_data/antigravity-suite-hud/api_usage_ledger.jsonl` |
| `AGY_HUD_OBSIDIAN_DAILY_DIR` | 可选：本地 Markdown/Obsidian 日报目录（纯只读展示脉搏） | 空（不启用） |
| `AGY_HUD_BEAUTIFY_BACKUP_DIR` | 可选：快捷方式原始备份目录 | `~/.gemini/config/agy-beautify/backups` |
| `AGY_HUD_API_MODE` | 可选：独立 API 运行模式（`paid` / `free` / `off`） | `paid` |
| `AGY_HUD_PAID_API_DISABLED` | 设为 `1` 时硬拦截付费挡位切换并跳过 Cloud Billing 抓取 | 空（未锁） |
| `AGY_HUD_KILLSWITCH_PATH` | 可选：本地熔断 JSON 配置文件路径 | 空 |
| `AGY_CLI_PATH` | 可选：`agy.exe` 自定义路径 | 自动探测 PATH / `%LOCALAPPDATA%\agy\bin\agy.exe` |

---

## 本地自检命令

```bash
node scripts/audit_release.mjs
```

---

## 致谢与开源协议

- 本项目主体（`antigravity-suite-hud` MCP App 插件、宋韵美学双模 `DESIGN.md`、12 项回归门禁及安全伴生补丁脚本）采用 **[MIT License](./LICENSE)** 开源。
- 伴生控制台所协同管理的桌面端美化侧车由独立 MIT 开源项目 **[`hongyanmo/agy-beautify`](https://github.com/hongyanmo/agy-beautify)** 提供，特此致谢原作者。
- 基于官方 **[`@modelcontextprotocol/ext-apps`](https://github.com/modelcontextprotocol/ext-apps)** 协议规范构建。
