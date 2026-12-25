#!/usr/bin/env node
/**
 * Antigravity Suite HUD v2.5.0 — Silent Background Cloud Quota Auto-Sync
 * ----------------------------------------------------------------------
 * Zero external dependencies (Node 22+ native WebSocket & fetch).
 * Automatically refreshes:
 *   1. Google Flow AI Credits (https://flow.google.com/)
 *   2. Google Cloud $100 Monthly Credits + $300 Welcome Credit
 *      (https://console.cloud.google.com/billing (set AGY_HUD_BILLING_URL))
 *   3. Google Drive 30 TB Quota (via local authenticated `gdrive readonly quota`)
 *
 * Strategy (0 popup, 0 focus steal, 0 AI token cost):
 *   - If persistent Flow Chrome CDP (default 127.0.0.1:9322) is already running,
 *     opens invisible background tabs (`Target.createTarget({ background: true })`),
 *     enables focus emulation for fast SPA hydration, extracts values, and closes tabs immediately.
 *   - If port 9322 is NOT running and `flow-browser-profile` is unlocked,
 *     launches Chrome in pure `--headless=new` on ephemeral port 9324, scrapes, and exits cleanly.
 *
 * Usage:
 *   node auto_cloud_sync.mjs [--targets flow,billing,drive] [--billing-url <url>] [--cdp-port 9322]
 */
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const DEFAULT_BILLING_URL =
  process.env.AGY_HUD_BILLING_URL ||
  'https://console.cloud.google.com/billing';
const DEFAULT_FLOW_URL = 'https://flow.google.com/';
const DEFAULT_CDP_PORT = Number(process.env.FLOW_CDP_PORT || 9322);
const HEADLESS_CDP_PORT = Number(process.env.AGY_HUD_HEADLESS_PORT || 9324);

function getProfileDir() {
  if (process.env.AGY_HUD_BROWSER_PROFILE) return process.env.AGY_HUD_BROWSER_PROFILE;
  if (process.env.FLOW_BROWSER_PROFILE) return process.env.FLOW_BROWSER_PROFILE;
  return path.join(process.env.LOCALAPPDATA || os.homedir(), 'agy-suite-hud-browser-profile');
}

function findFreePort(preferred = 0) {
  return new Promise((resolve, reject) => {
    const tryBind = (port) => {
      const srv = net.createServer();
      srv.unref();
      srv.on('error', () => {
        if (port !== 0) tryBind(0);
        else reject(new Error('Unable to allocate a free local CDP port'));
      });
      srv.listen(port, '127.0.0.1', () => {
        const addr = srv.address();
        const chosen = typeof addr === 'object' && addr ? addr.port : 0;
        srv.close(() => resolve(chosen));
      });
    };
    tryBind(Number.isInteger(preferred) && preferred > 0 ? preferred : 0);
  });
}

function findBrowserBin() {
  const candidates = [
    process.env.FLOW_BROWSER_BIN,
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function spawnHard(cmd, args, timeoutMs = 15000) {
  return new Promise((resolve) => {
    let ch;
    try {
      ch = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (err) {
      resolve({ ok: false, stdout: '', stderr: String(err?.message || err), timeout: false });
      return;
    }
    let stdout = '';
    let stderr = '';
    let settled = false;
    const done = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { ch.stdout?.destroy(); } catch {}
      try { ch.stderr?.destroy(); } catch {}
      try { ch.unref(); } catch {}
      resolve(res);
    };
    const timer = setTimeout(() => {
      if (ch.pid) {
        try {
          const k = spawn('taskkill.exe', ['/PID', String(ch.pid), '/T', '/F'], {
            stdio: 'ignore',
            windowsHide: true,
          });
          k.on('error', () => {});
          k.unref();
        } catch {}
      }
      done({ ok: false, stdout, stderr: 'TIMEOUT', timeout: true });
    }, timeoutMs);
    ch.stdout?.on('data', (d) => {
      if (stdout.length < 128 * 1024) stdout += d.toString('utf8');
    });
    ch.stderr?.on('data', (d) => {
      if (stderr.length < 32 * 1024) stderr += d.toString('utf8');
    });
    ch.on('error', (err) => done({ ok: false, stdout, stderr: String(err?.message || err), timeout: false }));
    ch.on('close', (code) => done({ ok: code === 0, code, stdout, stderr, timeout: false }));
  });
}

function findGdriveCmd() {
  const shimRoot = path.join(os.homedir(), '.gemini', 'antigravity', 'plugin_cli_shims');
  try {
    if (fs.existsSync(shimRoot)) {
      const dirs = fs
        .readdirSync(shimRoot, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => {
          const full = path.join(shimRoot, d.name, 'gdrive.cmd');
          if (!fs.existsSync(full)) return null;
          return { full, mtime: fs.statSync(full).mtimeMs };
        })
        .filter(Boolean)
        .sort((a, b) => b.mtime - a.mtime);
      if (dirs.length > 0) return dirs[0].full;
    }
  } catch {}
  return 'gdrive';
}

function parseHumanSizeToBytes(str) {
  const m = String(str || '').trim().match(/^([\d,.]+)\s*(B|KB|MB|GB|TB|PB)$/i);
  if (!m) return null;
  const val = Number(m[1].replace(/,/g, ''));
  if (!Number.isFinite(val)) return null;
  const unit = m[2].toUpperCase();
  const mult = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4, PB: 1024 ** 5 }[unit] || 1;
  return Math.round(val * mult);
}

async function syncDriveQuota() {
  const cmdPath = findGdriveCmd();
  const isCmd = /\.cmd$/i.test(cmdPath);
  const res = isCmd
    ? await spawnHard('cmd.exe', ['/c', cmdPath, 'readonly', 'quota'], 18000)
    : await spawnHard(cmdPath, ['readonly', 'quota'], 18000);
  if (!res.ok) {
    return { ok: false, error: (res.stderr || res.stdout || 'gdrive quota failed').trim().slice(0, 200) };
  }
  const out = res.stdout || '';
  const usedM = out.match(/Used:\s*([^\r\n]+)/i);
  const limitM = out.match(/Limit:\s*([^\r\n]+)/i);
  const trashM = out.match(/Trash:\s*([^\r\n]+)/i);
  if (!usedM || !limitM) {
    return { ok: false, error: `Unexpected gdrive output: ${out.slice(0, 160)}` };
  }
  const usedLabel = usedM[1].trim();
  const rawLimit = limitM[1].trim();
  const usedBytes = parseHumanSizeToBytes(usedLabel);
  const limitBytes = parseHumanSizeToBytes(rawLimit);
  let limitLabel = rawLimit;
  if (limitBytes && limitBytes >= 29 * 1024 ** 4) {
    const tb = Math.round(limitBytes / 1024 ** 4);
    const gb = (limitBytes / 1024 ** 3).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    limitLabel = `${gb} GB (${tb} TB)`;
  }
  return {
    ok: true,
    usedBytes: usedBytes ?? 0,
    limitBytes: limitBytes ?? 32985348833280,
    trashBytes: trashM ? parseHumanSizeToBytes(trashM[1].trim()) ?? 0 : 0,
    usedLabel,
    limitLabel,
    source: 'gdrive 自动实测',
  };
}

async function getCdpVersion(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(1800) });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.webSocketDebuggerUrl ? j : null;
  } catch {
    return null;
  }
}

async function isProfileLockedByProcess(profileDir) {
  // Check via WMIC/PowerShell only if needed, or try SingletonLock / Lockfile check
  const lockFiles = ['lockfile', 'SingletonLock'].map((f) => path.join(profileDir, f));
  for (const lf of lockFiles) {
    if (fs.existsSync(lf)) {
      try {
        // On Windows, Chrome locks `lockfile` exclusively; trying to open r+ fails if active
        const fd = fs.openSync(lf, 'r+');
        fs.closeSync(fd);
      } catch {
        return true;
      }
    }
  }
  return false;
}

async function acquireBrowserSession(primaryPort) {
  const existing = await getCdpVersion(primaryPort);
  if (existing) {
    return { wsUrl: existing.webSocketDebuggerUrl, mode: `reuse-cdp-${primaryPort}`, cleanup: async () => {} };
  }

  const profileDir = getProfileDir();
  if (!fs.existsSync(profileDir)) {
    return { wsUrl: null, error: `Profile not found: ${profileDir}` };
  }
  if (await isProfileLockedByProcess(profileDir)) {
    return { wsUrl: null, error: `Profile locked by another Chrome without CDP port ${primaryPort}` };
  }

  const bin = findBrowserBin();
  if (!bin) {
    return { wsUrl: null, error: 'Chrome/Edge binary not found' };
  }

  let headlessPort;
  try {
    headlessPort = await findFreePort(HEADLESS_CDP_PORT);
  } catch (err) {
    return { wsUrl: null, error: String(err?.message || err) };
  }

  let spawnFailed = false;
  let spawnErrMsg = '';
  const child = spawn(
    bin,
    [
      '--headless=new',
      `--remote-debugging-port=${headlessPort}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-background-networking',
      '--disable-extensions',
      'about:blank',
    ],
    { stdio: 'ignore', windowsHide: true }
  );
  child.on('error', (err) => {
    spawnFailed = true;
    spawnErrMsg = String(err?.message || err);
  });

  let ver = null;
  for (let i = 0; i < 30; i++) {
    if (spawnFailed) break;
    await sleep(300);
    ver = await getCdpVersion(headlessPort);
    if (ver) break;
  }

  const cleanup = async () => {
    if (child.pid) {
      try {
        await spawnHard('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], 4000);
      } catch {}
    }
  };

  if (!ver) {
    await cleanup();
    return {
      wsUrl: null,
      error: spawnFailed
        ? `Headless browser launch failed: ${spawnErrMsg}`
        : `Headless browser failed to bind port ${headlessPort}`,
    };
  }
  return { wsUrl: ver.webSocketDebuggerUrl, mode: `headless-ephemeral-${headlessPort}`, cleanup };
}

class BrowserCDP {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.closed = false;
  }
  failAllPending(err) {
    this.closed = true;
    const e = err instanceof Error ? err : new Error(String(err || 'CDP WebSocket closed'));
    for (const { reject } of this.pending.values()) {
      try { reject(e); } catch {}
    }
    this.pending.clear();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('CDP WS connect timeout')), 8000);
      this.ws.addEventListener('open', () => { clearTimeout(t); resolve(); }, { once: true });
      this.ws.addEventListener('error', (e) => { clearTimeout(t); reject(new Error(e?.message || 'CDP WS error')); }, { once: true });
    });
    this.ws.addEventListener('close', () => this.failAllPending(new Error('CDP WS closed')));
    this.ws.addEventListener('error', (e) => this.failAllPending(new Error(e?.message || 'CDP WS error')));
    this.ws.addEventListener('message', (ev) => {
      let m;
      try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message || JSON.stringify(m.error)));
        else resolve(m.result);
      }
    });
  }
  send(method, params = {}, sessionId = undefined, timeoutMs = 15000) {
    if (this.closed || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`CDP WS not open for ${method}`));
    }
    const cid = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(cid);
        reject(new Error(`CDP timeout on ${method}`));
      }, timeoutMs);
      this.pending.set(cid, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); },
      });
      const msg = { id: cid, method, params };
      if (sessionId) msg.sessionId = sessionId;
      try {
        this.ws.send(JSON.stringify(msg));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(cid);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }
  async withBackgroundTab(url, fn) {
    let targetId = null;
    try {
      const created = await this.send('Target.createTarget', { url, background: true });
      targetId = created.targetId;
      const attached = await this.send('Target.attachToTarget', { targetId, flatten: true });
      const sid = attached.sessionId;
      await this.send('Page.enable', {}, sid);
      await this.send('Runtime.enable', {}, sid);
      try {
        await this.send('Emulation.setFocusEmulationEnabled', { enabled: true }, sid);
      } catch {}
      const evalJs = async (expression) => {
        const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid);
        if (r?.exceptionDetails) {
          throw new Error(r.exceptionDetails.text || 'JS eval error');
        }
        return r?.result?.value;
      };
      return await fn({ sid, evalJs });
    } finally {
      if (targetId) {
        try { await this.send('Target.closeTarget', { targetId }, undefined, 4000); } catch {}
      }
    }
  }
  close() {
    this.failAllPending(new Error('CDP client closed'));
    try { this.ws?.close(); } catch {}
  }
}

function parseFlowText(txt) {
  const raw = String(txt || '');
  let remaining = null;
  const cnM = raw.match(/([\d,]+)\s*个\s*Google\s*Flow\s*点数/i) || raw.match(/([\d,]+)\s*(?:个)?\s*(?:Google\s*Flow\s*)?(?:点数|积分)/i);
  const enM = raw.match(/([\d,]+)\s*(?:Google\s*Flow\s*)?credits?/i);
  const hit = cnM || enM;
  if (hit) {
    const n = Number(hit[1].replace(/,/g, ''));
    if (Number.isFinite(n) && n >= 0 && n <= 10000000) remaining = n;
  }
  let resetText = '';
  const rCn = raw.match(/重置时间[：:]\s*([^\r\n]{2,40})/);
  const rEn = raw.match(/Resets?(?:\s+(?:on|at))?[：:]?\s*([^\r\n]{2,40})/i);
  if (rCn) resetText = rCn[1].trim();
  else if (rEn) resetText = rEn[1].trim();
  return { remaining, resetText };
}

async function scrapeFlow(cdp) {
  return await cdp.withBackgroundTab(DEFAULT_FLOW_URL, async ({ evalJs }) => {
    const t0 = Date.now();
    let clicked = false;
    while (Date.now() - t0 < 20000) {
      await sleep(1200);
      const st = await evalJs(`(() => ({
        href: location.href,
        txt: document.body ? document.body.innerText : ''
      }))()`);
      if (!st) continue;
      if (/accounts\.google\.com/i.test(st.href)) {
        return { ok: false, loginRequired: true, error: 'Flow 需要重新登录 Google 账号' };
      }
      const parsed = parseFlowText(st.txt);
      if (parsed.remaining !== null) {
        return { ok: true, remaining: parsed.remaining, resetText: parsed.resetText };
      }
      if (!clicked && st.txt.length > 80) {
        clicked = await evalJs(`(() => {
          const btns = Array.from(document.querySelectorAll('button, [role="button"], a'));
          const hit = btns.find(b => /credits|点数|积分|ULTRA|profile|account|头像/i.test(
            (b.innerText || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '')
          ));
          if (hit) { hit.click(); return true; }
          const imgs = Array.from(document.querySelectorAll('header img, nav img, button img'));
          const av = imgs.find(img => /googleusercontent|avatar|profile/i.test((img.src || '') + ' ' + (img.alt || '')));
          if (av && av.closest('button, [role="button"]')) {
            av.closest('button, [role="button"]').click();
            return true;
          }
          return false;
        })()`);
      }
    }
    return { ok: false, error: 'Flow 页面加载超时，未匹配到积分文本' };
  });
}

function parseDollar(s) {
  const m = String(s || '').match(/(?:US)?\$\s*([\d,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

function parseBillingCreditsFromRowsAndText(rows, fullText) {
  let monthlyLimitTotal = 0;
  let monthlyRemainingTotal = 0;
  let monthlyFound = false;
  let gcpFreeCreditUsd = null;
  const seenRowKeys = new Set();

  const inspectRow = (rowText) => {
    const clean = String(rowText || '').replace(/\u00a0/g, ' ');
    const normKey = clean.replace(/\s+/g, ' ').trim();
    if (!normKey || seenRowKeys.has(normKey)) return;
    seenRowKeys.add(normKey);
    const isActive = /(?:可用|Available|Active)/i.test(clean) && !/(?:已过期|Expired|已取消|Canceled)/i.test(clean);
    const amounts = [...clean.matchAll(/(?:US)?\$\s*([\d,]+(?:\.\d+)?)/gi)].map((m) => Number(m[1].replace(/,/g, '')));
    if (/CREDIT_TYPE_MONTHLY|Google Developer Program/i.test(clean)) {
      if (isActive && amounts.length >= 2) {
        monthlyRemainingTotal += amounts[0];
        monthlyLimitTotal += amounts[1];
        monthlyFound = true;
      } else if (isActive && amounts.length === 1) {
        monthlyRemainingTotal += amounts[0];
        monthlyLimitTotal += 100;
        monthlyFound = true;
      }
    } else if (/迎新赠金|Starter:Credit|Free Trial|Welcome credit/i.test(clean)) {
      if (isActive && amounts.length >= 1) {
        gcpFreeCreditUsd = amounts[0];
      }
    }
  };

  for (const r of rows || []) inspectRow(r);

  // Fallback to raw text block splitting if DOM rows missed
  if (!monthlyFound && fullText) {
    const normalized = String(fullText).replace(/\u00a0/g, ' ');
    const idx = normalized.search(/CREDIT_TYPE_MONTHLY|Google Developer Program/i);
    if (idx >= 0) {
      const slice = normalized.slice(Math.max(0, idx - 80), idx + 320);
      inspectRow(slice);
    }
    if (gcpFreeCreditUsd === null) {
      const wIdx = normalized.search(/迎新赠金|Starter:Credit|Free Trial/i);
      if (wIdx >= 0) {
        const slice = normalized.slice(wIdx, wIdx + 260);
        inspectRow(slice);
      }
    }
  }

  if (!monthlyFound) return { ok: false, error: '未在 Cloud Billing 页面匹配到月度 $100 抵扣金行' };
  const usedUsd = Math.max(0, Number((monthlyLimitTotal - monthlyRemainingTotal).toFixed(2)));
  return {
    ok: true,
    monthlyLimitUsd: Number(monthlyLimitTotal.toFixed(2)),
    remainingUsd: Number(monthlyRemainingTotal.toFixed(2)),
    usedUsd,
    gcpFreeCreditUsd: gcpFreeCreditUsd !== null ? Number(gcpFreeCreditUsd.toFixed(2)) : null,
  };
}

async function scrapeBilling(cdp, billingUrl) {
  return await cdp.withBackgroundTab(billingUrl, async ({ evalJs }) => {
    const t0 = Date.now();
    while (Date.now() - t0 < 28000) {
      await sleep(1500);
      const st = await evalJs(`(() => {
        const rows = Array.from(document.querySelectorAll('tr, [role="row"]'))
          .filter(r => !r.parentElement?.closest('tr, [role="row"]'))
          .map(r => r.innerText || '')
          .filter(Boolean);
        return {
          href: location.href,
          txt: document.body ? document.body.innerText : '',
          rows
        };
      })()`);
      if (!st) continue;
      if (/accounts\.google\.com/i.test(st.href)) {
        return { ok: false, loginRequired: true, error: 'Google Cloud 需要重新登录账号' };
      }
      if (/CREDIT_TYPE_MONTHLY|Google Developer Program|迎新赠金|Starter:Credit/i.test(st.txt)) {
        const parsed = parseBillingCreditsFromRowsAndText(st.rows, st.txt);
        if (parsed.ok) return parsed;
      }
    }
    return { ok: false, error: 'Google Cloud Billing 赠金表加载超时' };
  });
}

function parseCli(argv) {
  const opts = {
    targets: new Set(['flow', 'billing', 'drive']),
    billingUrl: DEFAULT_BILLING_URL,
    cdpPort: DEFAULT_CDP_PORT,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--targets') {
      const list = String(argv[++i] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (list.length) opts.targets = new Set(list);
    } else if (a === '--billing-url') {
      opts.billingUrl = argv[++i] || DEFAULT_BILLING_URL;
    } else if (a === '--cdp-port') {
      opts.cdpPort = Number(argv[++i] || DEFAULT_CDP_PORT);
    }
  }
  return opts;
}

async function main() {
  const opts = parseCli(process.argv);
  const result = {
    ok: true,
    ts: new Date().toISOString(),
    browserMode: null,
    flow: null,
    billing: null,
    drive: null,
  };

  const drivePromise = opts.targets.has('drive') ? syncDriveQuota() : Promise.resolve(null);

  const needBrowser = opts.targets.has('flow') || opts.targets.has('billing');
  if (needBrowser) {
    const sess = await acquireBrowserSession(opts.cdpPort);
    if (!sess.wsUrl) {
      const errObj = { ok: false, error: sess.error || 'Browser session unavailable' };
      if (opts.targets.has('flow')) result.flow = errObj;
      if (opts.targets.has('billing')) result.billing = errObj;
    } else {
      result.browserMode = sess.mode;
      const cdp = new BrowserCDP(sess.wsUrl);
      try {
        await cdp.connect();
        // Run Flow and Billing sequentially (cleaner & avoids contention on the same profile)
        if (opts.targets.has('flow')) {
          try {
            result.flow = await scrapeFlow(cdp);
          } catch (e) {
            result.flow = { ok: false, error: String(e?.message || e) };
          }
        }
        if (opts.targets.has('billing')) {
          try {
            result.billing = await scrapeBilling(cdp, opts.billingUrl);
          } catch (e) {
            result.billing = { ok: false, error: String(e?.message || e) };
          }
        }
      } catch (e) {
        const errObj = { ok: false, error: String(e?.message || e) };
        if (opts.targets.has('flow') && !result.flow) result.flow = errObj;
        if (opts.targets.has('billing') && !result.billing) result.billing = errObj;
      } finally {
        cdp.close();
        await sess.cleanup();
      }
    }
  }

  result.drive = await drivePromise;
  console.log(JSON.stringify(result));
}

main().catch((err) => {
  console.log(JSON.stringify({ ok: false, error: String(err?.message || err) }));
  process.exit(1);
});
