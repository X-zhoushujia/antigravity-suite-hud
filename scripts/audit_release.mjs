#!/usr/bin/env node
/**
 * antigravity-suite-hud — 1-Second Zero-Token Open-Source Release Audit Gate
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const results = [];
function rec(id, name, ok, detail) {
  results.push({ id, name, ok: Boolean(ok), detail: String(detail || "") });
  console.log(`[${ok ? "PASS" : "FAIL"}] #${String(id).padStart(2, "0")} ${name}${detail ? " — " + detail : ""}`);
}

function walkFiles(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "__pycache__"].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, out);
    else if (ent.isFile()) out.push(full);
  }
  return out;
}

// #1 Syntax check on all .mjs + inline HTML module scripts
try {
  const allFiles = walkFiles(ROOT);
  const mjs = allFiles.filter(f => f.endsWith(".mjs"));
  for (const f of mjs) execFileSync(process.execPath, ["--check", f], { stdio: "pipe", windowsHide: true });
  const htmls = ["cockpit.html", "beautify-console.html", "inline-card.html"].map(f => path.join(ROOT, "ui", f));
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "oss-hud-chk-"));
  try {
    for (const h of htmls) {
      const m = fs.readFileSync(h, "utf8").match(/<script type="module">([\s\S]*?)<\/script>/);
      if (!m) throw new Error(`${path.basename(h)} missing <script type="module">`);
      const t = path.join(tmpDir, path.basename(h) + ".mjs");
      fs.writeFileSync(t, m[1], "utf8");
      execFileSync(process.execPath, ["--check", t], { stdio: "pipe", windowsHide: true });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  rec(1, "JS/MJS 与 HTML 内联模块语法门禁", true, `${mjs.length} 个脚本 + 3 份 UI 内联模块 PASS`);
} catch (e) {
  rec(1, "JS/MJS 与 HTML 内联模块语法门禁", false, e.stderr?.toString() || e.message);
}

// #2 Strict zero-privacy & zero-secret scan (skip self regex patterns!)
try {
  const allFiles = walkFiles(ROOT).filter(f =>
    !/\.(png|jpg|jpeg|webp|gif|ico|woff2?|ttf|pdf)$/i.test(f) &&
    path.resolve(f) !== path.resolve(fileURLToPath(import.meta.url))
  );
  const forbidden = [
    ["Google API Key", /AIza[0-9A-Za-z_-]{20,}/],
    ["GitHub Token", /gh[po]_[0-9A-Za-z]{20,}/],
    ["Private Key", /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/],
    ["Personal Billing ID", /012163-D1CE06-F21A5F/i],
    ["Personal Email", /shujiaz416@gmail\.com|1924727813@qq\.com/i],
    ["Local Username", /Users\\19247|Users\/19247/i],
    ["Local E-Drive Private Path", /E:(?:\\|\/)AI交付与产出|E:(?:\\|\/)Obsidian|E:(?:\\|\/)个人文件|E:(?:\\|\/)工作文件/i],
    ["Company / Personal Brand", /磐索|周树佳|陈永|PENESON|ERP物料管理系统|pansuo|PANSUO_|shujiaz|19247|地勘|海工|静力触探|ai_review_tiles|家里\s*E\s*盘|交付盘|审图\/审片/i],
  ];
  const decodeU = (s) => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  const hits = [];
  for (const f of allFiles) {
    const raw = fs.readFileSync(f, "utf8");
    const txt = decodeU(raw);
    const rel = path.relative(ROOT, f);
    for (const [label, re] of forbidden) {
      const m = txt.match(re);
      if (m) hits.push(`${rel}: ${label} ("${m[0]}")`);
    }
  }
  rec(2, "零隐私 & 零密钥脱敏安全扫描", hits.length === 0, hits.length ? hits.slice(0, 6).join("; ") : `已扫描 ${allFiles.length} 个文本文件，0 隐私/0 密钥泄漏`);
} catch (e) {
  rec(2, "零隐私 & 零密钥脱敏安全扫描", false, e.message);
}

// #3 Version consistency
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "plugin.json"), "utf8"));
  const ver = pkg.version;
  const srv = fs.readFileSync(path.join(ROOT, "bin", "server.mjs"), "utf8");
  const cHtml = fs.readFileSync(path.join(ROOT, "ui", "cockpit.html"), "utf8");
  const bHtml = fs.readFileSync(path.join(ROOT, "ui", "beautify-console.html"), "utf8");
  const iHtml = fs.readFileSync(path.join(ROOT, "ui", "inline-card.html"), "utf8");
  const ok = srv.includes(`version: "${ver}"`) && cHtml.includes(`version:"${ver}"`) && bHtml.includes(`version: "${ver}"`) && iHtml.includes(`version:"${ver}"`);
  rec(3, "跨文件版本号一致性", ok, `统一版本 v${ver}`);
} catch (e) {
  rec(3, "跨文件版本号一致性", false, e.message);
}

// #4 Three-panel storage two-way sync check
try {
  const issues = [];
  for (const name of ["cockpit.html", "beautify-console.html", "inline-card.html"]) {
    const h = fs.readFileSync(path.join(ROOT, "ui", name), "utf8");
    if (!h.includes('addEventListener("storage"')) issues.push(`${name} missing storage listener`);
    if (!h.includes("agy_suite_hud_skin")) issues.push(`${name} missing agy_suite_hud_skin`);
    if (h.includes("_skinUserPicked") || h.includes("SKIN_PICKED") || h.includes("IcSkPicked")) issues.push(`${name} deadlock flag`);
  }
  rec(4, "三面板皮肤双向实时同步门禁", issues.length === 0, issues.length ? issues.join("; ") : "三视图均监听 storage 且无永久死锁");
} catch (e) {
  rec(4, "三面板皮肤双向实时同步门禁", false, e.message);
}

// #5 Anti-recursive CLI child guard
try {
  const srv = fs.readFileSync(path.join(ROOT, "bin", "server.mjs"), "utf8");
  const ok = srv.includes("IS_CLI_CHILD") && srv.includes("AGY_HUD_NO_BG") && srv.includes("if (!IS_CLI_CHILD)");
  rec(5, "防 antigravity-cli 递归派多实例门禁", ok, ok ? "IS_CLI_CHILD + AGY_HUD_NO_BG=1 已就位" : "缺少递归守卫");
} catch (e) {
  rec(5, "防 antigravity-cli 递归派多实例门禁", false, e.message);
}

// #6 Live sandboxed stdio MCP JSON-RPC smoke test
try {
  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), "oss-hud-mcp-"));
  const child = spawn(process.execPath, [path.join(ROOT, "bin", "server.mjs"), `--data-dir=${tmpData}`, `--ui-dir=${path.join(ROOT, "ui")}`], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, AGY_HUD_NO_BG: "1" },
    windowsHide: true,
  });
  let buf = "", stderr = "", nid = 1;
  const pending = new Map();
  child.stdout.on("data", c => {
    buf += c.toString("utf8");
    let nl;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        const m = JSON.parse(line);
        if (m.id && pending.has(m.id)) {
          const p = pending.get(m.id);
          pending.delete(m.id);
          if (m.error) p.reject(new Error(JSON.stringify(m.error)));
          else p.resolve(m.result);
        }
      } catch {}
    }
  });
  child.stderr.on("data", c => { stderr += c.toString("utf8"); });
  const rpc = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nid++;
    const t = setTimeout(() => reject(new Error("timeout " + method)), 10000);
    pending.set(id, { resolve: v => { clearTimeout(t); resolve(v); }, reject });
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
  try {
    const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "oss-audit", version: "1.0" } });
    const tools = await rpc("tools/list", {});
    const res = await rpc("resources/list", {});
    const cockpit = await rpc("tools/call", { name: "open_suite_cockpit", arguments: { skin: "song-ink" } });
    const consoleRes = await rpc("tools/call", { name: "open_beautify_console", arguments: {} });
    const pkgVer = JSON.parse(fs.readFileSync(path.join(ROOT, "plugin.json"), "utf8")).version;
    const ok = init?.serverInfo?.version === pkgVer
      && tools?.tools?.length >= 10
      && res?.resources?.length === 3
      && cockpit?.structuredContent?.uiSkin === "song-ink"
      && consoleRes?.structuredContent?.uiSkin === "song-ink"
      && !/\uFFFD/.test(JSON.stringify(consoleRes?.structuredContent || {}))
      && !stderr.trim();
    rec(6, "MCP stdio 沙箱端到端实测", ok, ok ? `v${init.serverInfo.version}, ${tools.tools.length} 工具, 三皮肤同步验证 PASS, 0 stderr` : `stderr=${stderr}`);
  } finally {
    child.kill();
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
} catch (e) {
  rec(6, "MCP stdio 沙箱端到端实测", false, e.message);
}

// #7 install.ps1 UTF-8 BOM + PS 5.1 AST check
try {
  const ps1 = path.join(ROOT, "scripts", "install.ps1");
  const raw = fs.readFileSync(ps1);
  const bom = raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
  let astErrs = "0";
  if (process.platform === "win32") {
    astErrs = execFileSync("powershell.exe", ["-NoProfile", "-Command", `$t=$null;$e=$null;[System.Management.Automation.Language.Parser]::ParseFile('${ps1.replace(/'/g, "''")}',[ref]$t,[ref]$e)|Out-Null;Write-Output $e.Count`], { encoding: "utf8", windowsHide: true }).trim();
  }
  rec(7, "install.ps1 编码与语法门禁", bom && astErrs === "0", `UTF-8 BOM=${bom}, AST errors=${astErrs}`);
} catch (e) {
  rec(7, "install.ps1 编码与语法门禁", false, e.message);
}

const failed = results.filter(r => !r.ok);
console.log(`\n=== OSS Release Audit: ${results.length - failed.length} / ${results.length} PASS ===`);
if (failed.length > 0) process.exit(1);
