---
version: 1.0
name: Song-Dynasty-Aesthetics
description: "Dual-mode Song Dynasty editorial & UI aesthetic system crafted for Antigravity Suite HUD: Night Ink (夜墨 · #0b0f12 pine-soot ink, #72beb5 Ru-ware celadon, #dcb76a mineral gold, #cf5648 cinnabar seal) and Xuan Paper (宣纸 · #f3ede0 aged warm paper, #211c16 deep charcoal ink, #186b64 celadon slate, #b5382e vermilion stamp). Built around restraint, generous negative space (留白), crisp hairline borders, serif editorial titles paired with tabular monospace telemetry, and zero garish neon gradients."

colors:
  # Night Ink Mode (夜墨 · 暗色主色板)
  ink-canvas: "#0b0f12"
  ink-surface-1: "#12181d"
  ink-surface-2: "#172026"
  ink-surface-3: "#1e2a31"
  ink-hairline: "#243139"
  ink-hairline-mid: "#344752"
  ink-hairline-strong: "#4e6977"
  ink-text-primary: "#f2ebdd"
  ink-text-secondary: "#cbc2b1"
  ink-text-muted: "#929c9e"
  ink-accent-celadon: "#72beb5"
  ink-accent-kiln: "#7aa5be"
  ink-accent-gold: "#dcb76a"
  ink-accent-jade: "#5eb08b"
  ink-accent-cinnabar: "#cf5648"

  # Xuan Paper Mode (宣纸 · 浅色主色板)
  paper-canvas: "#f3ede0"
  paper-surface-1: "#fbf8f1"
  paper-surface-2: "#f1ead9"
  paper-surface-3: "#e7dec8"
  paper-hairline: "#ddd1ba"
  paper-hairline-mid: "#c8b89a"
  paper-hairline-strong: "#aa9672"
  paper-text-primary: "#211c16"
  paper-text-secondary: "#4b4338"
  paper-text-muted: "#716658"
  paper-accent-celadon: "#186b64"
  paper-accent-kiln: "#285675"
  paper-accent-ochre: "#966014"
  paper-accent-pine: "#1f6b4a"
  paper-accent-cinnabar: "#b5382e"

typography:
  display-xl:
    fontFamily: '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif'
    fontSize: 44px
    fontWeight: 700
    lineHeight: 1.22
    letterSpacing: 1.2px
  headline:
    fontFamily: '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif'
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.32
    letterSpacing: 0.6px
  card-title:
    fontFamily: '"Noto Serif SC", "Songti SC", "STSong", "SimSun", serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.40
    letterSpacing: 0.4px
  body:
    fontFamily: '"Segoe UI", "Microsoft YaHei UI", "PingFang SC", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.72
    letterSpacing: 0.1px
  telemetry-mono:
    fontFamily: '"Cascadia Code", "JetBrains Mono", Consolas, monospace'
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.45
    fontVariantNumeric: tabular-nums
---

# Design System: 宋代美学 · 夜墨 / 宣纸双模规范（Song Dynasty Aesthetics）

> **定位**：面向 Antigravity 插件面板、独立离线 HTML 技术方案与东方雅致风 UI 的零外部依赖设计规范（支持暗黑「夜墨」与明亮「宣纸」双模）。  
> **核心气韵**：借鉴宋画院体工笔、汝窑天青釉色与澄心堂纸本装帧，坚持**“克制、留白、雅正、耐读”**——绝不做堆砌花哨贴纸或刺眼高饱和国潮。

---

## 1. 视觉哲学与核心法则（Visual Philosophy）

1. **素色打底，矿物提神（Mineral Restraint）**
   - 画面 85% 以上面积留给**松烟墨（`#0b0f12`）**或**澄心堂熟宣（`#f3ede0`）**；
   - 仅用汝窑天青、泥金/赭石、官窑青蓝与朱砂四组传统矿物低饱和色承担功能语义，避免赛博高饱和霓虹色污染雅致感。
2. **一印压轴，绝不泛滥（Single Vermilion Seal Rule）**
   - 朱砂红（夜墨 `#cf5648` / 宣纸 `#b5382e`）相当于宋画落款朱印：全页仅用于**品牌方印徽章、当前核心激活态、关键告警**，面积不超过视口的 3%。
3. **诗意标题 + 精密数据（Serif Titles + Tabular Mono Data）**
   - 大标题、章节名、卡片抬头使用系统离线可用的宋体衬线栈（`Noto Serif SC / Songti SC / STSong / SimSun`），营造书卷与刊刻骨力；
   - 正文说明回归清爽无衬线（`Microsoft YaHei UI / PingFang SC`）保证高密中文阅读零疲劳；
   - 所有数值、百分比、参数、金额强制等宽对齐（`font-variant-numeric: tabular-nums`），工程严谨度与东方审美兼得。
4. **暗纹退后，数据居前（Atmospheric Restraint）**
   - 若点缀折枝花木、远山轮廓线或宣纸细纹，必须固定为背景底层 `opacity: 0.08–0.14`、`pointer-events: none`，绝不漂浮遮挡正文、输入框或数据表。

---

## 2. 双模完整色板与对比度规范（Color Tokens & Contrast）

### 2.1 夜墨模式（Night Ink · 深色）

| 语义角色 | Hex 色号 | 传统色意象 | 使用场景与对比度要求 |
| :--- | :--- | :--- | :--- |
| 画布底色 `--bg-canvas` | `#0b0f12` | 松烟玄墨 | 页面全局背景，微带青黑冷调，不发死黑 |
| 主面板 `--bg-panel` | `#12181d` | 墨笺一层 | 主卡片、顶栏背景 |
| 嵌套面板 `--bg-panel-2` | `#172026` | 青墨二层 | 列表行、按钮默认态、次级信息槽 |
| 悬停/激活 `--bg-panel-3` | `#1e2a31` | 烟青三层 | 悬停反馈、选中标签底 |
| 极细边框 `--line-soft` | `#243139` | 淡墨界格 | 1px 卡片描边、表格分隔线 |
| 主文字 `--ink-1` | `#f2ebdd` | 月白宣字 | 主标题、核心指标（对比度 > 15:1） |
| 次文字 `--ink-2` | `#cbc2b1` | 绢灰次文 | 常规说明、表头 |
| 注释文字 `--ink-3` | `#929c9e` | 烟岚淡墨 | 时间戳、脚标、元信息 |
| 天青主色 `--c-celadon` | `#72beb5` | 汝窑天青 | 主要交互操作、数据进度、链接高亮 |
| 泥金强调 `--c-gold` | `#dcb76a` | 宋笺泥金 | VIP 徽章、创意积分、重点数字 |
| 官窑蓝 `--c-kiln` | `#7aa5be` | 官窑苍青 | 信息分类、主模型池、次级曲线 |
| 竹青绿 `--c-jade` | `#5eb08b` | 石绿竹青 | 在线状态脉冲、通过 PASS、存储正常 |
| 朱砂印红 `--c-cinnabar` | `#cf5648` | 印泥朱砂 | 品牌方印、临界告警、强调操作 |

### 2.2 宣纸模式（Xuan Paper · 浅色）

| 语义角色 | Hex 色号 | 传统色意象 | 使用场景与对比度要求 |
| :--- | :--- | :--- | :--- |
| 画布底色 `--bg-canvas` | `#f3ede0` | 澄心堂熟宣 | 全局暖米黄纸底，长时间阅读极度护眼 |
| 主面板 `--bg-panel` | `#fbf8f1` | 素笺白 | 卡片主体，略亮于底纸，自然浮起 |
| 嵌套面板 `--bg-panel-2` | `#f1ead9` | 浅绢底 | 按钮、嵌套行、表头浅底 |
| 悬停/激活 `--bg-panel-3` | `#e7dec8` | 古绢深底 | 悬停交互态 |
| 极细边框 `--line-soft` | `#ddd1ba` | 乌丝栏浅线 | 1px 精致纸本界栏，绝不用纯黑粗框 |
| 主文字 `--ink-1` | `#211c16` | 松烟浓墨 | 主标题与正文（对比度 > 13.5:1） |
| 次文字 `--ink-2` | `#4b4338` | 焦墨次文 | 正文段落、表格单元格 |
| 注释文字 `--ink-3` | `#716658` | 淡墨批注 | 次要标签、日期、页脚 |
| 汝窑深青 `--c-celadon` | `#186b64` | 釉下深青 | 主按钮文字/边框、核心数据强调（对比度 > 5.8:1） |
| 官窑靛青 `--c-kiln` | `#285675` | 花青石靛 | 重点链接、进度条、关键分组 |
| 赭石古金 `--c-ochre` | `#966014` | 矿物赭金 | 创意/数值高亮、温馨提示（绝不用发白浅黄！） |
| 松石黛绿 `--c-pine` | `#1f6b4a` | 松柏黛绿 | 正常状态、PASS 徽章、通过项 |
| 朱砂印红 `--c-cinnabar` | `#b5382e` | 篆刻朱印 | 方印徽章、当前激活胶囊、P0 风险警示 |

---

## 3. 组件与版式规范（Component Patterns）

1. **方印徽章（Seal Stamp Emblem）**
   - 尺寸 `28px–34px` 正方形，圆角 `6px–9px`（模拟石印微磨边），底色 `#b5382e`（渐变至 `#962b22`），内嵌 `box-shadow: inset 0 0 0 2px rgba(251, 248, 241, 0.28)` 仿古印边框，居中单字宋体（如 `宋`、`磐`、`录`）。
2. **乌丝栏卡片（Scroll-Border Card）**
   - 圆角 `10px–12px`；1px 极细 `var(--line-soft)` 边框；卡片顶部居中一条 `1px` 渐隐矿物色细光线（天青/泥金/朱砂）；
   - 宣纸模式禁止厚重黑阴影，仅允许 `0 2px 10px rgba(78, 60, 35, 0.06)` 轻纸投影。
3. **三段式胶囊切换器（Skin / View Switcher）**
   - 外框 `padding: 2px; border-radius: 8px`，宣纸模式下选中项落朱砂印底 `#b5382e` + 素笺字 `#fbf8f1`；夜墨模式下选中项落泥金微透底 `rgba(220, 183, 106, 0.16)` + 泥金描边。
4. **顶部气韵细线（Top Accent Beam）**
   - 顶部 `2px` 满宽细线：`transparent → 天青 → 泥金/赭金 → 朱砂 → transparent`，一眼建立宋代色阶锚点。
5. **表格与参数卡（配合 IBM / Vercel 穿插规则）**
   - 用于复盘报告、阶段年报或高雅产品手册时，可用本规范定全局画布/配色/字阶，数据表严格遵守 1px 淡墨/乌丝细线 + `tabular-nums`，严禁阴影叠阴影。

---

## 4. 适用场景与搭配建议（When to Use）

- **最契合场景**：
  - 个人背书总结 / 阶段复盘长文 / 年度述职报告（宣纸模式极耐长读，微信转发极具辨识度）；
  - 个人工作台 / 谷歌全家桶面板皮肤（夜墨模式夜间护眼，宣纸模式日间清雅）；
  - 品牌文化页、高雅对外演示封面、纪念/里程碑回顾 HTML。
- **不建议直接替代的场景**：
  - 高密度财务/ERP 数据表格（建议改用紧凑等宽工业风）；
  - 常规硬核硬件《开发方案》（默认沿用《CPT120m》石墨白 + `vercel.DESIGN.md`）；
  - 深海硬科技产品视频与高反差参数对比（默认沿用 `linear` / `spacex` / `dji`）。
- **推荐穿插配方**：
  - `song-aesthetics.DESIGN.md`（宣纸/夜墨主骨架） + `ibm.DESIGN.md`（直角高密数据表与验收清单）→ **东方雅韵 × 工业精密** 个人背书与阶段复盘 HTML。

---

## 5. 严禁踩坑清单（Anti-Patterns）

- ❌ **禁止在宣纸浅底上使用高亮度浅色字**（如 `#8eeeff`、`#fde68a`、`#6ee7b7`），所有强调文字必须压深至 WCAG AA（≥ 4.5:1）以上。
- ❌ **禁止引入外网字体 CDN 阻塞离线打开**：必须使用本地系统自带宋体/黑体/等宽字体栈，保证微信离线秒开。
- ❌ **禁止在文字或表单正上方叠高透明度花鸟动画**：花木/远山仅可做极淡静态 SVG 背景水印（`opacity ≤ 0.14`）居边角留白处。
- ❌ **禁止每张卡片都盖朱砂印**：一屏内朱砂印章不超过 1–2 处，保持留白与高级感。
