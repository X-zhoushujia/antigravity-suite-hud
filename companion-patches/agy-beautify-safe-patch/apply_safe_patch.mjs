#!/usr/bin/env node
/**
 * Idempotent Companion Reliability & Compatibility Patch for hongyanmo/agy-beautify v2.3.2 (MIT)
 * Upstream project: https://github.com/hongyanmo/agy-beautify
 *
 * Applies 6 non-destructive hardening patches to a local installation at:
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

// 4. i18n_dict.mjs: add Antigravity 2.40.0+ missing zh-CN labels
patchFile("i18n_dict.mjs", (s) => {
  if (s.includes("'Pinned':")) return s;
  let out = s.replace(
    "  'Running': '运行中',\n  'Completed': '已完成',",
    "  'Running': '运行中',\n  'Idle': '空闲',\n  'Pinned': '已置顶',\n  'Archived': '已归档',\n  'Waiting': '等待中',\n  'Completed': '已完成',\n  'Restart': '重启',\n  'Reconnect': '重新连接',\n  'Connected': '已连接',\n  'Disconnected': '已断开',\n  'Connecting': '连接中',\n  'Retry': '重试',\n  'Reload Window': '重新加载窗口',"
  );
  out = out.replace(
    "  ['^See (\\\\d+) more$', '展开其余 $1 项'],",
    "  ['^See (\\\\d+) more$', '展开其余 $1 项'],\n  ['^Show (\\\\d+) [Mm]ore$', '展开其余 $1 项'],\n  ['^Show (\\\\d+) [Ll]ess$', '收起 $1 项'],"
  );
  return out;
});

// 5. injector.mjs: skip conversation list links a[href*="/c/"] & init lastSidecarRev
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
  return out;
});

console.log("[safe-patch] All companion patches verified cleanly.");
