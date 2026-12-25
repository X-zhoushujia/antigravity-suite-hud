<div align="center">

# Antigravity Suite HUD

**Real-Time Google AI Suite Quota Cockpit × Song Dynasty Dual-Mode Aesthetics × Companion Beautify & i18n Console**

*Official Native MCP App Plugin for Google Antigravity 2.40+ · Zero `app.asar` Patching · Update-Proof Architecture*

[![License: MIT](https://img.shields.io/badge/License-MIT-72beb5.svg)](./LICENSE)
[![Version](https://img.shields.io/badge/Version-v2.5.0-dcb76a.svg)](./plugin.json)
[![Antigravity](https://img.shields.io/badge/Antigravity-2.40%2B-5e6ad2.svg)](https://antigravity.google)
[![Audit Gate](https://img.shields.io/badge/Release%20Audit-7%2F7%20PASS-00ca8e.svg)](./scripts/audit_release.mjs)

[English](./README_EN.md) · [简体中文](./README.md) · [Song Aesthetics DESIGN.md](./design-system/song-aesthetics.DESIGN.md) · [Defect Ledger](./references/defect-ledger.md)

</div>

---

## Highlights

- **Unified Real-Time Google AI Suite Dashboard (`open_suite_cockpit` / `suite_quota_brief`)**:
  - Live Antigravity 5-hour & weekly rolling quotas for both Gemini 4 and Claude/GPT via official `agy usage --json` (protected by `IS_CLI_CHILD` + `AGY_HUD_NO_BG=1` against recursive `antigravity-cli` spawning).
  - Silent background sync (`bin/auto_cloud_sync.mjs`) for Google Flow AI Credits, Google Cloud Billing credits, and Google Drive quota via `gdrive` CLI.
  - Standalone Gemini API cost presets (`gemini-helium` / `Neon Flex` / `Neon High`), optional zero-cost free-tier / paid-API killswitch guard (`AGY_HUD_API_MODE`, `AGY_HUD_PAID_API_DISABLED`), local JSONL ledger, top-bar Gemini Web quick launch, and adaptive 8/16/32/64 GB RAM radar.
  - Ephemeral free-port CDP probing, WebSocket fail-fast pending cleanup, and deduplicated Billing row parsing in `bin/auto_cloud_sync.mjs`, plus atomic retry file writes across state & settings.
- **Song Dynasty Dual-Mode Aesthetics (3-Skin Live Two-Way Sync)**:
  - Instant switching between **Deep Sea (Ocean)**, **Song · Night Ink (`song-ink`)**, and **Song · Xuan Paper (`song-paper`)** across all 3 views (`cockpit`, `beautify-console`, `inline-card`) via `storage` events and server persistence.
  - Includes the complete zero-CDN [`design-system/song-aesthetics.DESIGN.md`](./design-system/song-aesthetics.DESIGN.md) specification.
- **Update-Proof Companion Beautify & i18n Console (`open_beautify_console`)**:
  - Lives right beside Suite HUD in both the left sidebar (`global`) and right `+` side-pane (`aux_pane`) — completely native MCP App, so it **never disappears** even when an Antigravity update resets desktop shortcuts.
  - Live health check for `--remote-debugging-port=0` + `--remote-debugging-address=127.0.0.1`, `DevToolsActivePort`, sidecar PID (`runtime-pid.json`), and Windows `.lnk` shortcuts, with 1-click auto-backup & shortcut recovery, 8 live 1.5s hot-sync switches, 4 high-risk module locks, atomic `.tmp + renameSync` writes, and 1-click Safe Mode.
- **Zero-Token Release Audit Gate (`scripts/audit_release.mjs`) & Permanent Defect Ledger (`references/defect-ledger.md`)**:
  - Verifies `.mjs` & inline HTML module syntax, zero-privacy/zero-secret compliance, version consistency, cross-panel `storage` sync, anti-recursion guards, live sandboxed stdio MCP JSON-RPC roundtrips, and PowerShell AST validity in ~1 second.

---

## Screenshots (Sanitized Demo Data)

| Song · Night Ink (Cockpit) | Song · Xuan Paper (Cockpit) |
| :---: | :---: |
| ![Cockpit Night Ink](./assets/screenshots/cockpit-song-ink.png) | ![Cockpit Xuan Paper](./assets/screenshots/cockpit-song-paper.png) |

| Song · Night Ink (8-Switch Console) | Deep Sea · Post-Update Warn State |
| :---: | :---: |
| ![Console Night Ink](./assets/screenshots/console-song-ink.png) | ![Console Ocean Warn](./assets/screenshots/console-ocean-warn.png) |

---

## Quick Install (Windows)

> **Note (`HUD-001`)**: Antigravity skips NTFS Junctions/Symlinks when scanning `plugins/`. Always install as a real directory (handled automatically by `install.ps1`).

```powershell
git clone https://github.com/X-zhoushujia/antigravity-suite-hud.git
cd antigravity-suite-hud

# Install official MCP App plugin
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# Optional: apply 7 reliability, hot-sync & offline tool-step zh-CN hardening patches to an existing hongyanmo/agy-beautify v2.3.2 install
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -ApplyCompanionPatch
```

## Optional Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `AGY_HUD_ACCOUNT` | Display label shown in cockpit header | `Google AI Ultra` |
| `AGY_HUD_BILLING_URL` | Direct Google Cloud Billing credits URL | `https://console.cloud.google.com/billing` |
| `AGY_HUD_BROWSER_PROFILE` | Chrome/Edge user-data-dir for silent Flow/Billing sync | `%LOCALAPPDATA%\agy-suite-hud-browser-profile` |
| `AGY_HUD_LEDGER_PATH` | Local Gemini API usage ledger `.jsonl` path | `~/.gemini/antigravity/plugin_data/antigravity-suite-hud/api_usage_ledger.jsonl` |
| `AGY_HUD_OBSIDIAN_DAILY_DIR` | Optional read-only Markdown daily-notes folder | *(disabled)* |
| `AGY_HUD_BEAUTIFY_BACKUP_DIR` | Shortcut backup folder for Beautify Console | `~/.gemini/config/agy-beautify/backups` |

## Upstream Attribution & License

- Licensed under the **[MIT License](./LICENSE)** (`Copyright (c) 2026 X-zhoushujia`).
- The optional companion patch in [`companion-patches/agy-beautify-safe-patch/`](./companion-patches/agy-beautify-safe-patch/README.md) targets the independent MIT open-source project **[`hongyanmo/agy-beautify`](https://github.com/hongyanmo/agy-beautify)** without redistributing upstream code.
