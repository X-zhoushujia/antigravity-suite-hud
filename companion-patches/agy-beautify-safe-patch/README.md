# Companion Safe Reliability Patch for `hongyanmo/agy-beautify` (v2.3.2)

> **Upstream Attribution & License**: [`hongyanmo/agy-beautify`](https://github.com/hongyanmo/agy-beautify) is an independent open-source project released under the **MIT License** by **hongyanmo**. This folder does **not** redistribute the upstream codebase — it only provides an optional, idempotent local reliability & compatibility patch script for users who install `agy-beautify` v2.3.2 alongside `antigravity-suite-hud`.

## What `apply_safe_patch.mjs` hardens (6 fixes)

1. **Atomic `settings.json` writes + corrupt-JSON cache preservation (`settings.mjs`)**: Replaces raw `writeFileSync` with `.tmp + renameSync`, tracks `mtimeMs:size` for 1.5s external hot-sync from `antigravity-suite-hud`, and preserves the last valid in-memory cache on transient parse errors instead of falling back to defaults.
2. **External hot-sync callback + on-demand DSH bridge gating (`server.mjs`)**: Wires `setExternalChangeListener` so external `settings.json` changes immediately sync `extSubagent`, `imBridge`, and conflict cache; only starts the local DSH HTTP bridge when `extSubagentEnabled === true`; writes `runtime-pid.json` for exact sidecar PID health checks.
3. **Manual overwrite-update safety guard (`server.mjs`)**: When `autoCheckUpdate === false`, blocks accidental manual overwrite updates that would erase local patches.
4. **Companion MCP App false-positive whitelist (`conflict_detector.mjs`)**: Whitelists `antigravity-suite-hud` (an official isolated-iframe MCP App with zero CDP injection) so keyword scanning never raises false red conflict alerts.
5. **Antigravity 2.40.0+ missing zh-CN UI dictionary entries (`i18n_dict.mjs`)**: Adds `Pinned`, `Idle`, `Archived`, `Waiting`, `Show N More/Less`, `Restart`, `Reconnect`, `Connected`, `Disconnected`, `Connecting`, `Retry`, `Reload Window`.
6. **Conversation title protection (`injector.mjs`)**: Adds `a[href*="/c/"]` to `i18nTextSkipSelector` so user conversation titles named `Plan`/`System`/`Files` are never mis-translated, and initializes `lastSidecarRev` cleanly on injection.

## Usage

```bash
node companion-patches/agy-beautify-safe-patch/apply_safe_patch.mjs
```

The script is **idempotent** (safe to run multiple times) and automatically creates `.orig.bak` backups before modifying any file.
