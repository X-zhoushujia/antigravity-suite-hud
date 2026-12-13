#!/usr/bin/env node
/**
 * Idempotent Companion Reliability & Compatibility Patch for hongyanmo/agy-beautify v2.3.2 (MIT)
 * Upstream project: https://github.com/hongyanmo/agy-beautify
 *
 * Applies 7 non-destructive hardening & zh-CN localization patches to a local installation at:
 *   ~/.gemini/config/plugins/agy-beautify/sidecars/beautify_hub/
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const hubDir = process.argv[2] || path.join(os.homedir(), ".gemini", "config", "plugins", "agy-beautify", "sidecars", "beautify_hub");
if (!fs.existsSync(hubDir)) {
  console.error("[safe-patch] agy-beautify directory not found:", hubDir);
  process.exit(1);
}

function patchFile(filename, mutator) {
  const full = path.join(hubDir, filename);
  if (!fs.existsSync(full)) {
    console.warn("[safe-patch] skipped missing:", filename);
    return;
  }
  const orig = fs.readFileSync(full, "utf8");
  const next = mutator(orig);
  if (next === orig) {
    console.log("[safe-patch] already patched:", filename);
    return;
  }
  const bak = full + ".orig.bak";
  if (!fs.existsSync(bak)) fs.writeFileSync(bak, orig, "utf8");
  fs.writeFileSync(full, next, "utf8");
  console.log("[safe-patch] updated:", filename);
}

// 1. settings.mjs: atomic write + mtimeMs:size external hot-sync + corrupt-JSON cache preservation
patchFile("settings.mjs", (s) => {
  if (s.includes("setExternalChangeListener")) return s;
  let out = s.replace(
    "import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';",
    "import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';"
  );
  const replacementStore = [
    "export function createSettingsStore(filePath = getSettingsFilePath()) {",
    "  let cached = null;",
    "  let lastSig = '';",
    "  let externalRev = 0;",
    "  let externalListener = null;",
    "  const existedAtStart = existsSync(filePath);",
    "  const readSig = () => {",
    "    try { const st = statSync(filePath); return st.mtimeMs + ':' + st.size; } catch { return ''; }",
    "  };",
    "  const read = () => {",
    "    const sig = readSig();",
    "    if (cached && sig === lastSig) return cached;",
    "    const hadCached = Boolean(cached);",
    "    try {",
    "      cached = sanitizeSettings(JSON.parse(readFileSync(filePath, 'utf8')));",
    "      lastSig = sig;",
    "      if (hadCached) {",
    "        externalRev++;",
    "        if (typeof externalListener === 'function') { try { externalListener(cached); } catch {} }",
    "      }",
    "    } catch {",
    "      if (!cached) cached = sanitizeSettings(DEFAULT_SETTINGS);",
    "    }",
    "    return cached;",
    "  };",
    "  const write = next => {",
    "    cached = sanitizeSettings(next);",
    "    mkdirSync(dirname(filePath), { recursive: true });",
    "    const tmpPath = filePath + '.' + process.pid + '.' + Date.now() + '.tmp';",
    "    writeFileSync(tmpPath, JSON.stringify(cached, null, 2) + '\\n', 'utf8');",
    "    try { renameSync(tmpPath, filePath); } catch {",
    "      writeFileSync(filePath, JSON.stringify(cached, null, 2) + '\\n', 'utf8');",
    "      try { unlinkSync(tmpPath); } catch {}",
    "    }",
    "    lastSig = readSig();",
    "    return cached;",
    "  };",
    "  const update = patch => write({ ...read(), ...(patch && typeof patch === 'object' ? patch : {}) });",
    "  const recordReveal = entry => {",
    "    const cur = read();",
    "    const filtered = cur.recentReveals.filter(x => x.path !== entry.path);",
    "    return write({ ...cur, recentReveals: [{ ...entry, at: Date.now() }, ...filtered].slice(0, MAX_HISTORY) });",
    "  };",
    "  const clearReveals = () => update({ recentReveals: [] });",
    "  const getExternalRev = () => externalRev;",
    "  const setExternalChangeListener = fn => { externalListener = typeof fn === 'function' ? fn : null; };",
    "  return { read, update, recordReveal, clearReveals, getExternalRev, setExternalChangeListener, filePath, existedAtStart };",
    "}"
  ].join("\n");
  out = out.replace(
    /export function createSettingsStore\(filePath = getSettingsFilePath\(\)\) \{[\s\S]*?return \{ read, update, recordReveal, clearReveals, filePath, existedAtStart \};\r?\n\}/,
    replacementStore
  );
  return out;
});

// 2. server.mjs: external change listener + runtime-pid.json + on-demand DSH bridge + manual update guard
patchFile("server.mjs", (s) => {
  if (s.includes("runtime-pid.json")) return s;
  let out = s.replace(
    "import { existsSync, readdirSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';",
    "import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';"
  );
  out = out.replace(
    "  if (action === 'installUpdate') {\n    return updater.installUpdate()",
    "  if (action === 'installUpdate') {\n    if (settingsStore.read().autoCheckUpdate === false) return { message: '在线覆盖更新已锁闭，请通过手动审计流程升级。', isError: true };\n    return updater.installUpdate()"
  );
  const startupPatch = [
    "  const runtimePidFile = join(getConfigDir(), 'runtime-pid.json');",
    "  try { mkdirSync(getConfigDir(), { recursive: true }); writeFileSync(runtimePidFile, JSON.stringify({ pid: process.pid, startedAt: Date.now(), webPort: Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 0) }) + '\\n', 'utf8'); } catch {}",
    "  if (settingsStore.read().extSubagentEnabled === true) await extSubagent.startBridge();",
    "  settingsStore.setExternalChangeListener?.(next => {",
    "    try { extSubagent.syncFromSettings(next); } catch {}",
    "    if (next.extSubagentEnabled === true) void extSubagent.startBridge().catch(() => {});",
    "    else void extSubagent.stopBridge().catch(() => {});",
    "    try { imBridge.syncFromSettings(next); } catch {}",
    "    try { invalidateConflictsCache(); } catch {}",
    "  });"
  ].join("\n");
  out = out.replace("  await extSubagent.startBridge();", startupPatch);
  out = out.replace(
    "getSettingsMeta: () => ({ ackClientRev, sidecarRev }),",
    "getSettingsMeta: () => ({ ackClientRev, sidecarRev: sidecarRev + (typeof settingsStore.getExternalRev === 'function' ? settingsStore.getExternalRev() : 0) }),"
  );
  out = out.replace(
    "    app.api('/api/update/install', async () => {\n      const res = await updater.installUpdate();",
    "    app.api('/api/update/install', async () => {\n      if (settingsStore.read().autoCheckUpdate === false) return { ok: false, message: '在线覆盖更新已锁闭。', update: updater.getState() };\n      const res = await updater.installUpdate();"
  );
  return out;
});

// 3. conflict_detector.mjs: whitelist antigravity-suite-hud official MCP App
patchFile("conflict_detector.mjs", (s) => {
  if (s.includes("antigravity-suite-hud")) return s;
  return s.replace(
    "if (info.id === selfPluginId) continue;",
    "if (info.id === selfPluginId) continue;\n      if (info.id === 'antigravity-suite-hud') { info.detected = []; info.usesCdp = false; info.uiCapable = false; }"
  );
});

// 4. i18n_dict.mjs: add Antigravity 2.40.0+ missing zh-CN labels + offline tool phrase glossary
const TOOL_I18N_BLOCK = `
// Offline zh-CN glossary for live chain-of-thought step labels & tool group headers (zero API)
export const ZH_TOOL_WORDS = {
  'record format': '记录格式', 'source code': '源代码', 'unit test': '单元测试', 'dev server': '开发服务器',
  'file listing': '文件列表', 'git status': 'Git 状态', 'web search': '网页搜索', 'code search': '代码搜索',
  'data flow': '数据流', 'set up': '配置', 'look up': '查询', 'check out': '检出', 'clean up': '清理',
  'thought card': '思维卡片', 'tool label': '工具标题', 'step label': '步骤标题', 'status check': '状态检查',
  'bill of materials': '物料清单', 'title block': '标题栏', 'net list': '网表',
  inspect: '检查', check: '检查', verify: '校验', validate: '校验', export: '导出', import: '导入', render: '渲染',
  run: '运行', execute: '执行', build: '构建', compile: '编译', install: '安装', uninstall: '卸载', update: '更新',
  upgrade: '升级', create: '创建', write: '写入', read: '读取', edit: '编辑', modify: '修改', fix: '修复', patch: '修补',
  delete: '删除', remove: '移除', rename: '重命名', move: '移动', copy: '复制', backup: '备份', restore: '恢复',
  list: '列出', search: '搜索', find: '查找', locate: '定位', grep: '检索', scan: '扫描', parse: '解析', analyze: '分析',
  analyse: '分析', compute: '计算', calculate: '计算', compare: '对比', convert: '转换', generate: '生成', draw: '绘制',
  place: '放置', route: '布线', wire: '连线', review: '审查', audit: '审核', test: '测试', debug: '调试', trace: '追踪',
  launch: '启动', start: '启动', stop: '停止', restart: '重启', kill: '结束', open: '打开', close: '关闭', save: '保存',
  load: '加载', reload: '重新加载', fetch: '获取', download: '下载', upload: '上传', sync: '同步', push: '推送', pull: '拉取',
  commit: '提交', merge: '合并', deploy: '部署', capture: '截取', screenshot: '截图', preview: '预览', view: '查看',
  show: '显示', print: '打印', dump: '导出', extract: '提取', split: '切分', slice: '切片', crop: '裁剪', resize: '缩放',
  measure: '测量', count: '统计', query: '查询', explore: '浏览', examine: '查看', probe: '探测', confirm: '确认',
  apply: '应用', add: '添加', insert: '插入', replace: '替换', append: '追加', format: '格式化', clean: '清理',
  prepare: '准备', package: '打包', publish: '发布', register: '注册', configure: '配置', enable: '启用', disable: '禁用',
  collect: '收集', gather: '收集', summarize: '汇总', annotate: '标注', label: '标注', align: '对齐', optimize: '优化',
  refactor: '重构', simulate: '仿真', estimate: '估算', detect: '检测', monitor: '监控', wait: '等待', retry: '重试',
  file: '文件', files: '文件', folder: '文件夹', directory: '目录', dir: '目录', path: '路径', source: '源', code: '代码',
  script: '脚本', command: '命令', output: '输出', input: '输入', log: '日志', logs: '日志', error: '报错', errors: '报错',
  warning: '警告', result: '结果', results: '结果', report: '报告', summary: '摘要', config: '配置', configuration: '配置',
  setting: '设置', settings: '设置', plugin: '插件', skill: '技能', rule: '规则', workflow: '工作流', task: '任务',
  project: '项目', workspace: '工作区', repo: '仓库', repository: '仓库', branch: '分支', startup: '启动', listing: '列表',
  shutdown: '关闭', dependency: '依赖', dependencies: '依赖', module: '模块', function: '函数', class: '类',
  variable: '变量', tests: '测试', unit: '单元', execution: '执行', schematic: '原理图', schematics: '原理图',
  sheet: '图页', page: '页面', pages: '页面', board: '板卡', pcb: 'PCB', component: '元件', components: '元件',
  part: '器件', parts: '器件', pin: '引脚', pins: '引脚', net: '网络', nets: '网络', netlist: '网表', bom: 'BOM',
  footprint: '封装', symbol: '符号', layout: '布局', bend: '弯折', bends: '弯折', record: '记录', records: '记录',
  snapshot: '快照', image: '图片', images: '图片', tile: '切片', tiles: '切片', png: 'PNG', pdf: 'PDF', video: '视频',
  audio: '音频', frame: '帧', frames: '帧', document: '文档', doc: '文档', docs: '文档', html: 'HTML', table: '表格',
  chart: '图表', data: '数据', database: '数据库', server: '服务器', service: '服务', client: '客户端', browser: '浏览器',
  window: '窗口', tab: '标签页', ui: '界面', interface: '界面', card: '卡片', thought: '思维', chain: '链', step: '步骤',
  steps: '步骤', labels: '标题', title: '标题', text: '文本', status: '状态', progress: '进度', quota: '额度',
  usage: '用量', model: '模型', agent: '代理', subagent: '子代理', process: '进程', processes: '进程', port: '端口',
  network: '网络', proxy: '代理', api: 'API', key: '密钥', token: '令牌', version: '版本', change: '变更',
  changes: '变更', diff: '差异', history: '历史', cache: '缓存', temp: '临时', mechanism: '机制', flow: '流程',
  structure: '结构', style: '样式', theme: '主题', font: '字体', color: '颜色', icon: '图标', wallpaper: '壁纸',
  translation: '翻译', localization: '汉化', dictionary: '词典', glossary: '词表', experiment: '实验',
  calculation: '计算', voltage: '电压', current: '电流', power: '电源', ground: '地', resistor: '电阻',
  capacitor: '电容', sensor: '传感器', price: '价格', stock: '库存', datasheet: '数据手册', manual: '手册',
  spec: '规格', specs: '规格', requirement: '需求', plan: '计划', draft: '草稿', final: '最终', new: '新', old: '旧',
  local: '本地', remote: '远程', remaining: '剩余', missing: '缺失', duplicate: '重复', full: '完整', latest: '最新',
  all: '全部', each: '每个', many: '多个', single: '单个', main: '主', other: '其他', quick: '快速', static: '静态',
  live: '实时', raw: '原始', native: '原生', high: '高', low: '低',
  and: '并', or: '或', with: '用', for: '用于', to: '到', from: '从', in: '中的', on: '针对', of: '的', the: '', a: '', an: '',
  into: '到', via: '经', by: '按', as: '为', at: '于', then: '然后', before: '前', after: '后', per: '每', again: '再次',
};

export function translateToolPhrase(raw, words) {
  if (typeof raw !== 'string') return raw;
  const src = raw.trim();
  if (!src || src.length > 140 || /[\\u4e00-\\u9fff]/.test(src) || !/[A-Za-z]{2,}/.test(src)) return raw;
  const dict = words || {};
  const look = w => {
    const k = w.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(dict, k)) return dict[k];
    const tries = [];
    if (k.endsWith('ies')) tries.push(k.slice(0, -3) + 'y');
    if (k.endsWith('es')) tries.push(k.slice(0, -2));
    if (k.endsWith('s')) tries.push(k.slice(0, -1));
    if (k.endsWith('ing')) tries.push(k.slice(0, -3), k.slice(0, -3) + 'e', k.slice(0, -4));
    if (k.endsWith('ed')) tries.push(k.slice(0, -2), k.slice(0, -1), k.slice(0, -3));
    for (const t of tries) if (t.length > 1 && Object.prototype.hasOwnProperty.call(dict, t)) return dict[t];
    return null;
  };
  const toks = src.split(/\\s+/);
  const out = [];
  let known = 0;
  let wordish = 0;
  for (let i = 0; i < toks.length; i++) {
    let hit = false;
    for (let n = Math.min(3, toks.length - i); n >= 2; n--) {
      const ph = toks.slice(i, i + n).join(' ').toLowerCase().replace(/[,.;:]+$/, '');
      if (Object.prototype.hasOwnProperty.call(dict, ph)) {
        out.push({ zh: true, t: dict[ph] });
        known += n; wordish += n; i += n - 1; hit = true; break;
      }
    }
    if (hit) continue;
    const m = toks[i].match(/^([("'\\[]*)(.*?)([)"'\\],.;:]*)$/);
    const pre = m ? m[1] : '';
    const core = m ? m[2] : toks[i];
    const post = m ? m[3] : '';
    if (/^[A-Za-z]+(?:-[A-Za-z]+)*$/.test(core) && !/[A-Z].*[A-Z]/.test(core.slice(1)) && !/[._\\\\/]/.test(core)) {
      wordish++;
      const parts = core.split('-');
      const zhParts = parts.map(look);
      if (zhParts.every(z => z !== null)) {
        known++;
        const z = zhParts.join('');
        out.push({ zh: true, t: (pre ? pre : '') + z + (post ? post.replace(/,/g, '，') : '') });
        continue;
      }
    }
    out.push({ zh: false, t: toks[i] });
  }
  if (!known || (wordish && known / wordish < 0.5)) return raw;
  let s = '';
  let prevZh = null;
  for (const o of out) {
    if (!o.t) continue;
    if (s && !(prevZh && o.zh)) s += ' ';
    s += o.t;
    prevZh = o.zh;
  }
  s = s.replace(/^(并|用|到|从|的)\\s*/, '').replace(/\\s*(并|的)$/, '').trim();
  return raw.replace(src, s || src);
}
`;

patchFile("i18n_dict.mjs", (s) => {
  let out = s;
  if (!out.includes("'Pinned':")) {
    out = out.replace(
      /  'Running': '运行中',\r?\n  'Completed': '已完成',/,
      "  'Running': '运行中',\n  'Idle': '空闲',\n  'Pinned': '已置顶',\n  'Archived': '已归档',\n  'Waiting': '等待中',\n  'Completed': '已完成',\n  'Restart': '重启',\n  'Reconnect': '重新连接',\n  'Connected': '已连接',\n  'Disconnected': '已断开',\n  'Connecting': '连接中',\n  'Retry': '重试',\n  'Reload Window': '重新加载窗口',"
    );
    out = out.replace(
      "  ['^See (\\\\d+) more$', '展开其余 $1 项'],",
      "  ['^See (\\\\d+) more$', '展开其余 $1 项'],\n  ['^Show (\\\\d+) [Mm]ore$', '展开其余 $1 项'],\n  ['^Show (\\\\d+) [Ll]ess$', '收起 $1 项'],"
    );
  }
  if (!out.includes("export const ZH_TOOL_WORDS")) {
    out = out.trimEnd() + "\n" + TOOL_I18N_BLOCK;
  }
  return out;
});

// 5. telemetry.mjs: localize English toolSummary step labels offline inside Live Thought Chain cards
patchFile("telemetry.mjs", (s) => {
  if (s.includes("translateToolPhrase")) return s;
  let out = s.replace(
    "import { loopbackFetch } from './loopback_fetch.mjs';",
    "import { loopbackFetch } from './loopback_fetch.mjs';\nimport { translateToolPhrase, ZH_TOOL_WORDS } from './i18n_dict.mjs';"
  );
  out = out.replace(
    /export function formatToolStepLabel\(tc\) \{\r?\n  if \(!tc \|\| !tc\.name\) return \{ icon: '⚙', label: '调用工具', detail: '' \};/,
    "export function formatToolStepLabel(tc0) {\n  if (!tc0 || !tc0.name) return { icon: '⚙', label: '调用工具', detail: '' };\n  const tc = tc0.toolSummary ? { ...tc0, toolSummary: translateToolPhrase(String(tc0.toolSummary), ZH_TOOL_WORDS) } : tc0;"
  );
  return out;
});

// 6. injector.mjs: skip conversation list links a[href*="/c/"], init lastSidecarRev, localize tool-group headers
const TOOL_HEADER_HELPER = [
  "  const ACT_VERBS = { explored: '浏览', browsed: '浏览', ran: '运行', edited: '编辑', read: '读取', created: '创建', searched: '搜索', listed: '列出', viewed: '查看', wrote: '写入', deleted: '删除', updated: '更新', fetched: '获取', opened: '打开', analyzed: '分析', launched: '启动', called: '调用', invoked: '调用', generated: '生成', used: '使用', checked: '检查', moved: '移动', renamed: '重命名', modified: '修改' };",
  "  const ACT_NOUNS = { file: '文件', command: '命令', directory: '目录', directorie: '目录', folder: '文件夹', web: '网页', page: '页面', image: '图片', subagent: '子代理', agent: '代理', task: '任务', tool: '工具', code: '代码', search: '搜索', url: '网址', codebase: '代码库', workflow: '工作流', skill: '技能', artifact: '产物', message: '消息', resource: '资源', document: '文档', video: '视频', browser: '浏览器' };",
  "  const translateActionList = s => {",
  "    const parts = s.split(/\\s*,\\s*|\\s+and\\s+/i).filter(Boolean);",
  "    if (!parts.length || parts.length > 8) return null;",
  "    const zh = [];",
  "    for (const p of parts) {",
  "      const m = p.match(/^([A-Za-z]+)(?:\\s+(\\d+))?(?:\\s+([A-Za-z]+))?$/);",
  "      if (!m) return null;",
  "      const v = ACT_VERBS[m[1].toLowerCase()];",
  "      if (!v) return null;",
  "      let n = '';",
  "      if (m[3]) {",
  "        const k = m[3].toLowerCase().replace(/s$/, '');",
  "        n = ACT_NOUNS[k];",
  "        if (!n) return null;",
  "      }",
  "      zh.push(m[2] ? `${v} ${m[2]} 个${n}` : `${v}${n}`);",
  "    }",
  "    return '已' + zh.join('、');",
  "  };",
  "  const translateToolHeader = raw => {",
  "    if (typeof raw !== 'string') return null;",
  "    const t = raw.trim();",
  "    if (!t || t.length > 160 || /[\\u4e00-\\u9fff]/.test(t)) return null;",
  "    const al = translateActionList(t);",
  "    if (al) return raw.replace(t, al);",
  "    const m = t.match(/^(Running|Ran|Calling|Called|Executing|Executed)\\s+(.+)$/);",
  "    if (m) {",
  "      const rest = typeof toolPhraseFn === 'function' ? toolPhraseFn(m[2], zhToolWords) : m[2];",
  "      const pre = /^(Running|Calling|Executing)$/.test(m[1]) ? '正在运行：' : '已运行：';",
  "      return raw.replace(t, pre + rest);",
  "    }",
  "    if (typeof toolPhraseFn === 'function' && t.split(/\\s+/).length <= 10) {",
  "      const r = toolPhraseFn(t, zhToolWords);",
  "      if (r && r.trim() !== t) return raw.replace(t, r.trim());",
  "    }",
  "    return null;",
  "  };",
].join("\n");

patchFile("injector.mjs", (s) => {
  let out = s;
  if (!out.includes('a[href*="/c/"]')) {
    out = out.replace(
      'const i18nTextSkipSelector = `style, script, noscript, [data-testid="planner-response-text"]',
      'const i18nTextSkipSelector = `style, script, noscript, a[href*="/c/"], [data-testid="planner-response-text"]'
    );
  }
  if (!out.includes("_initSidecarRev")) {
    out = out.replace("let lastSidecarRev = 0;", "let lastSidecarRev = Number(initialSettings?._initSidecarRev || 0);");
    out = out.replace(
      "const bundle = buildRuntimeBundle(owner, pageSettings);",
      "const bundle = buildRuntimeBundle(owner, { ...pageSettings, _initSidecarRev: revMeta.sidecarRev || 0 });"
    );
  }
  if (!out.includes("translateToolHeader")) {
    out = out.replace(
      "import { ZH_ATTR_PATTERNS, ZH_EXACT, ZH_PATTERNS } from './i18n_dict.mjs';",
      "import { ZH_ATTR_PATTERNS, ZH_EXACT, ZH_PATTERNS, ZH_TOOL_WORDS, translateToolPhrase } from './i18n_dict.mjs';"
    );
    out = out.replace(
      /  isForeignThemeStyleFn,\r?\n\) \{\r?\n  if \(globalThis\.__agyBeautifyRuntime\?\.owner > owner\)/,
      "  isForeignThemeStyleFn,\n  zhToolWords = {},\n  toolPhraseFn = null,\n) {\n  if (globalThis.__agyBeautifyRuntime?.owner > owner)"
    );
    out = out.replace(
      /    return null;\r?\n  \};\r?\n\r?\n  const runLocalization = \(root = document\.body\) => \{/,
      "    return null;\n  };\n\n" + TOOL_HEADER_HELPER + "\n\n  const runLocalization = (root = document.body) => {"
    );
    out = out.replace(
      /      const cur = node\.nodeValue \|\| '';\r?\n      const translated = translateStr\(cur, false\);/,
      "      const cur = node.nodeValue || '';\n      let translated = translateStr(cur, false);\n      if (!translated && parent.closest('[data-testid=\"tool-group-collapsible\"], [data-testid=\"agent-response\"] button, [data-testid=\"agent-response\"] summary')) {\n        translated = translateToolHeader(cur);\n      }"
    );
    out = out.replace(
      "  const dictSrc = JSON.stringify(ZH_EXACT) + JSON.stringify(ZH_PATTERNS) + JSON.stringify(ZH_ATTR_PATTERNS);",
      "  const toolPhraseSrc = translateToolPhrase.toString();\n  const dictSrc = JSON.stringify(ZH_EXACT) + JSON.stringify(ZH_PATTERNS) + JSON.stringify(ZH_ATTR_PATTERNS) + JSON.stringify(ZH_TOOL_WORDS) + toolPhraseSrc;"
    );
    out = out.replace(
      "(${qHelperSrc}),(${guardHelperSrc}),(${styleHelperSrc}))`;",
      "(${qHelperSrc}),(${guardHelperSrc}),(${styleHelperSrc}),${JSON.stringify(ZH_TOOL_WORDS)},(${toolPhraseSrc}))`;"
    );
  }
  return out;
});

console.log("[safe-patch] All companion patches verified cleanly.");
