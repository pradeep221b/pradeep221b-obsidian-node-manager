# Node Manager - Obsidian Plugin

A powerful Obsidian plugin for managing `[[wikilinks]]` vault-wide. Add, remove, and bulk-add terms with live preview, case-variant discovery, grouped accordion interface, and full operation history with undo.

## Features

- **Dashboard** — Vault statistics (nodes & connections count), advanced nodes list with search/sort, top 25 / least 25 toggle
- **Add Node** — Add `[[brackets]]` to terms with case-variant discovery, per-word preview buttons, live feedback
- **Remove Node** — Remove `[[brackets]]` with per-word buttons, friendly preview descriptions, node file cleanup
- **History** — View and undo recent operations (50 most recent), organized by date with collapsible groups
- **Case-Insensitive Variant Search** — Type "air" → find "air", "Air", "AIR" all at once with separate buttons
- **Grouped Accordion Preview** — Multi-word input grouped by typed term, collapsible, with variant counts
- **Operation History** — All operations logged to `_System/operation-log.md`, full undo support
- **Conflict Prevention** — Undo paired ADD/REMOVE entries safely without conflicting operations
- **Windows Filesystem Safe** — Case-insensitive node file matching for Windows NTFS

## Installation

1. Clone or download this repository
2. Place it in your Obsidian vault's `.obsidian/plugins/` directory
3. Enable the plugin in Obsidian Settings → Community Plugins
4. Click the ribbon icon or use commands to open

## Building

```bash
npm install
npm run build
```

For development with watch mode:
```bash
npm run dev
```

## Project Structure

```
node-manager-plugin/
├── src/
│   ├── main.ts              ← Plugin entry point, command registration
│   ├── NodeManagerView.ts   ← 4-tab sidebar UI (Dashboard, Add, Remove, History)
│   ├── NodeScanner.ts       ← Vault scanning, connection counting
│   ├── NodeAdder.ts         ← Add brackets logic, case-variant discovery
│   ├── NodeRemover.ts       ← Remove brackets logic
│   ├── NodeMultiAdd.ts      ← Bulk add logic
│   ├── NodeSimilar.ts       ← Near-duplicate detection
│   ├── NodeHealth.ts        ← Orphan/broken link repair
│   └── OperationLog.ts      ← Log reading/writing
├── manifest.json            ← Plugin manifest
├── package.json             ← Dependencies
├── tsconfig.json            ← TypeScript config
├── esbuild.config.mjs       ← Build config
├── styles.css               ← Plugin styles (theme-aware, dark/light)
├── main.js                  ← Bundled output (auto-generated)
└── README.md
```

## Key Changes (Latest Sessions)

### Session 2 (2026-04-13)
- **Health Tab Removed** — Cleaner UI, focus on core operations
- **Dashboard Simplified** — Now shows only Nodes + Connections count + Advanced nodes section
- **Advanced Nodes Section** — Top 25 / Least 25 toggle with real-time search filtering
- **History In-Place Undo** — No full re-render, smooth row-by-row undo
- **Undo Conflict Prevention** — Paired ADD/REMOVE entries auto-remove to prevent conflicting undos
- **Preview Text Polish** — Better descriptions (em-dash, "links" instead of "brackets", "will be removed" instead of "deleted")
- **Description Text Updates** — Clearer tab instructions for users

### Session 1 (2026-04-12)
- **Per-Word Add/Remove Buttons** — Each term gets its own button in preview
- **Auto-Clear Preview** — Disappears when all rows are done
- **Not-Found Feedback** — Red-bordered notification below input
- **Case-Variant Search** — `findCaseVariants()` and `findBracketedVariants()` methods
- **Grouped Accordion Preview** — Collapsible groups by typed term with variant counts
- **Windows Filesystem Bug Fix** — Case-insensitive node file lookup
- **Dashboard Redesign** — Health card, metric cards, issues section

## Usage

### Add a Node
1. Click the Node Manager ribbon icon (network icon)
2. Go to **Add Node** tab
3. Type a term (e.g., "Python")
4. Press Enter to see preview
5. Each case variant gets its own `[Add]` button
6. Variants are grouped by typed term with collapsible headers
7. Click `[Add]` on any variant to add it
8. Preview auto-clears when all rows are done

### Remove a Node
1. Go to **Remove Node** tab
2. Type a term
3. Press Enter to see preview
4. Same grouped, per-variant button interface
5. Description shows: "[[term]] — X links across Y files · node file will be removed"
6. Click `[Remove]` on any variant to remove it

### View Dashboard
1. Go to **Dashboard** tab
2. See **Nodes** and **Connections** counts
3. Search or toggle between **Top 25** and **Least 25** most-connected nodes
4. Color-coded by connection count: green (10+), yellow (3-9), red (0-2)
5. Click `↻ Refresh` to rescan vault

### Check History
1. Go to **History** tab
2. See last 50 operations grouped by date
3. Expand/collapse date groups with triangle toggle
4. Click `[Undo]` on any operation to reverse it
5. Paired ADD/REMOVE entries auto-remove to prevent conflicts

## Core Rules

- **Case-Insensitive Discovery** — Type "air" to find all variants ("air", "Air", "AIR") that exist in vault
- **Exact Case Matching for Add/Remove** — Each variant is added/removed as written (preserves exact casing)
- **Whole-Word Boundaries** — "ML" never matches inside "HTML"
- **No Double Brackets** — Already `[[bracketed]]` terms are skipped during add
- **Append, Don't Overwrite** — Node files appended to, never truncated
- **Atomic Operations** — Multi-add is all-or-nothing
- **Full History** — Every operation logged to `_System/operation-log.md`
- **Scope** — Only `Chats/` and `Daily/` folders scanned for content; `Nodes/` folder for node files

## Requirements

- Obsidian 1.0.0+
- No external dependencies

## Author

Pradeep Sriramula

## License

GPL-3.0

## Changelog

### v1.0.0 (2026-04-13)
- Health tab removed for cleaner UI
- Dashboard simplified to nodes + connections + advanced search
- Advanced nodes section with Top 25 / Least 25 toggle and search
- History undo now in-place without re-render
- Undo conflict prevention for paired ADD/REMOVE entries
- Preview text descriptions improved

### v0.9.0 (2026-04-12)
- Per-word add/remove buttons in preview
- Auto-clearing preview when all rows done
- Case-insensitive variant search
- Grouped accordion preview with collapsible headers
- Windows filesystem case-insensitive node file lookup
- Dashboard redesign with health card and metric cards
- Not-found feedback below input bar
