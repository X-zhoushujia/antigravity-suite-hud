---
name: suite-hud
description: >-
  Open or sync the Antigravity Suite HUD (real-time Google AI Suite quota cockpit with Ocean / Song Dynasty Night Ink / Xuan Paper 3-skin live two-way sync) and the adjacent Beautify & i18n Console (1-click post-update debug-port shortcut repair, 8 live hot-sync toggles, and 4 high-risk module locks). Activate when the user asks to view quotas, switch HUD themes, inspect Antigravity debug ports, or repair shortcuts after an official update.
---

# Antigravity Suite HUD & Beautify Console (v2.4.1)

This skill powers the `antigravity-suite-hud` official MCP App plugin (zero `app.asar` modification, survives every Antigravity update):

1. **Suite Quota Cockpit (`open_suite_cockpit`)**: Opens in the left sidebar (full-screen `global`) or right side panel (`aux_pane`), with optional `tab`, `highlightPool`, and `skin` (`"ocean" | "song-ink" | "song-paper"`) arguments.
2. **Beautify & i18n Maintenance Console (`open_beautify_console`)**: Sits right next to Suite HUD in both the left sidebar and right `+` menu. Live-checks Antigravity debug flags, `DevToolsActivePort`, companion `agy-beautify` sidecar PID, and Windows shortcuts; supports 1-click post-update shortcut flag repair, 8 live 1.5s hot-sync toggles, 4 high-risk background locks, and 1-click Safe Mode.
3. **Inline Quota Brief (`suite_quota_brief`)**: Renders a compact 5-cell live telemetry strip directly inside the chat thread.
4. **Manual/Agent Quota Sync (`sync_quota_snapshot`)**: Persists freshly observed Flow credits, Cloud Billing usage, or Drive quota snapshots.
