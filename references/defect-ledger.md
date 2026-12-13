# 谷歌全家桶 & 美化与汉化控制台 · 永久漏洞回归台账（Defect Ledger）

> 遵循「首席检查员自进化 + 零 Token 回归门禁」机制：凡已踩过的实坑，永久入账并代码化进 `scripts/audit_release.mjs`（1 秒零 Token 发布门禁），杜绝同类退化复发。

| 编号 | 级别 | 日期 (UTC+8) | 历史真实事故 / 缺陷 | 根因定位 | 永久代码防线 |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **HUD-001** | P0 | 2026-12-13 | NTFS 目录联接安装 `agy-beautify` 导致插件完全不被扫描加载 | Antigravity `GetAllPlugins` 忽略 `ReparsePoint` 插件目录 | 必须以真实目录安装于 `~/.gemini/config/plugins/agy-beautify`（门禁 #3） |
| **HUD-002** | P0 | 2026-12-13 | 快捷方式列表出现中文乱码（`ʼ˵` / `E:\ļ\\Antigravity.lnk`） | Windows PS 5.1 stdout 默认 GBK，Node 按 UTF-8 解码 | PS 首行显式 `[Console]::OutputEncoding = UTF8` 且 Node 侧用 `targets` 权威 UTF-8 覆盖 `label/path`（门禁 #8） |
| **HUD-003** | P0 | 2026-12-13 | 520px 窄侧边栏卡片严重横向溢出，右侧开关全被裁切不可见 | CSS Grid `1fr` 隐式 `minmax(auto,1fr)` 被 `nowrap` 长路径撑宽 | 全链路 `minmax(0,1fr)` + `min-width:0` + 窄屏 `.sc-path` 自动 `overflow-wrap:anywhere`（视觉门禁 + 门禁 #6） |
| **HUD-004** | P0 | 2026-12-13 | 跨进程非原子写 `settings.json` + 解析失败静默回退 `DEFAULT_SETTINGS`，击穿防护锁并抹掉用户配置 | `writeFileSync` 非原子截断；`settings.mjs` 在 `catch` 中直接覆盖 `DEFAULT_SETTINGS`（含 `autoCheckUpdate: true`） | 双端改为 `.tmp + renameSync` 原子写盘；`settings.mjs` 损坏保留旧缓存且安全默认值锁闭；`server.mjs` 拒写损坏文件并备份 `.bak`（门禁 #4） |
| **HUD-005** | P0 | 2026-12-13 | 外部写 `settings.json` 未热停后台长连接，且 DSH 本地桥在禁用态仍无条件监听端口并每 1.5s 刷盘 | `server.mjs` 无条件 `extSubagent.startBridge()`；外部变更未回调 `syncFromSettings` | 增加 `setExternalChangeListener` 联动 `extSubagent`/`imBridge`/`conflicts`；`extSubagentEnabled === false` 时禁止启动 DSH 桥与状态刷盘（门禁 #5） |
| **HUD-006** | P1 | 2026-12-13 | 误将极光壁纸/思维链/左下角卡片当成冲突项强制关闭，且 `AGY Beautify` 冲突检测误报「谷歌全家桶」2 项红警 | 锁闭清单过宽；`conflict_detector.mjs` 关键词扫到 `plugin.json`/`DevToolsActivePort` 误判 MCP App 为 CDP 注入 | 仅锁闭 4 项高风险后台模块，8 项美化/汉化全开放独立开关；`conflict_detector.mjs` 将 `antigravity-suite-hud` 标为伴生零冲突（`usesCdp=false`）（门禁 #9） |
| **HUD-007** | P1 | 2026-12-13 | 三面板皮肤双向同步在已打开状态下失效 | 缺少 `storage` 跨页监听，且 `SKIN_PICKED`/`_skinUserPicked` 永久阻断后端 `uiSkin` 回流 | 三份 HTML 统一监听 `storage("agy_suite_hud_skin")`，以 `SKIN_URL_LOCKED` + 2s 乐观锁取代永久死锁（门禁 #4） |
| **HUD-008** | P1 | 2026-12-13 | 后台调 `agy usage --json` 引发 `antigravity-cli` 递归派生多实例与重复云端抓取风暴 | `agy` 启动时重新拉起全局 MCP 服务并触发 `triggerBackgroundRefresh` | `IS_CLI_CHILD` 检测 `antigravity-cli` 或 `AGY_HUD_NO_BG=1` 禁止后台定时巡检；调 `agy` 时透传 `AGY_HUD_NO_BG=1`（门禁 #7） |
| **HUD-009** | P1 | 2026-12-13 | `patchBeautifyShortcuts` 漏补半截参数、未用 `-LiteralPath`，进程识别仅靠 `server.mjs` 撞名 | 正则只查 `--remote-debugging-port=0`；PS 路径未加 `-LiteralPath` | 同时校验 `port=0` 与 `address=127.0.0.1`；全量改用 `-LiteralPath`；sidecar 启动写入 `runtime-pid.json` 精准识别 PID（门禁 #10） |
| **HUD-010** | P1 | 2026-12-13 | `AGY Beautify` 手动更新按钮未锁死，误点会把已删 `hooks.json`/`mcp_config.json` 覆盖写回 | `action==='installUpdate'` 与 `/api/update/install` 未检查 `autoCheckUpdate===false` | 当 `autoCheckUpdate===false` 时在两条入口硬拦截覆盖更新（门禁 #3） |
| **HUD-011** | P1 | 2026-12-13 | 一键卸载脚本漏删 `sidecar_data`、硬编码用户名 `<username>` 且未检查进程占用 | 初始脚本写死路径、未清理 sidecar 运行目录 | 全改 `$env:USERPROFILE` + `-LiteralPath` + 运行中进程提醒（含 `-ForceClose`）+ 同步清理 `sidecar_data\agy-beautify`（门禁 #11） |
| **HUD-012** | P1 | 2026-12-13 | 清单/SKILL/MCP 协议版本号与文案滞后，本地备份 Git 私有同步仓遗漏 `agy-beautify` 且未推送 | 多处分散文案未联动更新；`sync_from_local.ps1` 白名单缺新插件 | 全量统一 `2.4.1` 与「美化与汉化」口径；同步脚本纳入 `agy-beautify`；门禁强制校验 SHA-256 与 Git 洁净态（门禁 #2 & #12） |
