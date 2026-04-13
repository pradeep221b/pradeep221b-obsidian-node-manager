# Node Manager Obsidian Plugin - Build Instructions

## Quick Start

```bash
cd /path/to/node-manager-plugin

# Install dependencies
npm install

# Build for production
npm run build

# Or develop with watch mode
npm run dev
```

## Installation in Obsidian

1. **Copy to Obsidian plugins directory:**
   ```
   ~/.obsidian/plugins/obsidian-node-manager/
   ```

2. **Enable in Obsidian:**
   - Open Obsidian Settings
   - Go to Community Plugins
   - Find "Node Manager"
   - Click Enable

3. **Or for development:**
   - Use `npm run dev` to rebuild on file changes
   - Restart Obsidian to reload the plugin

## Project Structure

```
node-manager-plugin/
├── src/
│   ├── main.ts              (157 lines) - Entry point & controller
│   ├── NodeManagerView.ts   (457 lines) - 6-tab sidebar UI
│   ├── NodeScanner.ts       (128 lines) - Vault analysis
│   ├── NodeAdder.ts         (139 lines) - Add logic
│   ├── NodeRemover.ts       (88 lines)  - Remove logic
│   ├── NodeMultiAdd.ts      (73 lines)  - Bulk add logic
│   ├── NodeSimilar.ts       (107 lines) - Duplicate finder
│   ├── NodeHealth.ts        (101 lines) - Health repair
│   └── OperationLog.ts      (96 lines)  - Log management
│
├── manifest.json            - Plugin metadata
├── package.json             - Dependencies
├── tsconfig.json            - TypeScript config
├── esbuild.config.mjs       - Build config
├── styles.css               - UI styles (304 lines)
└── README.md                - Full documentation
```

## Files Overview

### Core Modules

**main.ts** - Plugin controller
- Registers sidebar view (leaf type)
- Adds ribbon icon
- Registers 4 commands
- Initializes all modules

**NodeManagerView.ts** - 6-tab UI
- Dashboard tab (stats, health, top 10)
- Add Node tab (with preview)
- Remove Node tab (with file selection)
- Multi Add tab (bulk operations)
- History tab (undo operations)
- Health tab (orphans, broken links, similar nodes)

**NodeScanner.ts** - Vault analyzer
- Scans Chats/ and Daily/ folders
- Counts node connections
- Detects orphan nodes
- Detects broken links
- Calculates health score

**NodeAdder.ts** - Add brackets
- Preview addition
- Add [[brackets]] to files
- Create/update node files

**NodeRemover.ts** - Remove brackets
- Preview removal
- Remove [[brackets]] with selective skip
- Delete node files

**NodeMultiAdd.ts** - Bulk add
- Multi-term preview
- Atomic all-or-nothing execution
- Combined reporting

**NodeSimilar.ts** - Duplicate finder
- Find name containment patterns
- Merge similar nodes
- Consolidate references

**NodeHealth.ts** - Health repair
- Delete orphan nodes
- Fix broken links
- Batch operations

**OperationLog.ts** - Logging
- Read operation history
- Write new entries
- Parse log format

## Development

### Watch Mode
```bash
npm run dev
```
Automatically rebuilds on file changes. Restart Obsidian to test.

### Production Build
```bash
npm run build
```
Creates optimized `main.js` with sourcemap.

### Code Style

- TypeScript strict mode enabled
- All UI uses native Obsidian API
- Follows Obsidian plugin conventions
- Dark/light theme aware CSS

## Features Implemented

✓ Dashboard with vault statistics  
✓ Add node with live preview  
✓ Remove node with selective files  
✓ Bulk add multiple terms atomically  
✓ Operation history (last 20)  
✓ Undo any operation  
✓ Vault health score (100 max, 0 min)  
✓ Orphan node detection & deletion  
✓ Broken link detection & repair  
✓ Near-duplicate detection & merge  
✓ Case-sensitive exact matching  
✓ Full operation logging  
✓ Obsidian native UI  
✓ Dark/light theme support  

## Command Palette

The plugin registers these commands:

- "Node Manager: Open Panel" - Open sidebar
- "Node Manager: Quick Add Node" - Jump to Add tab
- "Node Manager: Show Dashboard" - Jump to Dashboard
- "Node Manager: Undo Last Operation" - Jump to History

## File Size

- **Total**: 1,753 lines of code
- **TypeScript**: 1,346 lines (9 modules)
- **Styles**: 304 lines
- **Config**: 103 lines

## Requirements

- Node.js 14+
- npm or yarn
- Obsidian 1.0.0+

## Browser Support

Works in Obsidian on:
- Windows
- macOS
- Linux
- iPad (iOS Obsidian)
- Android (Obsidian Mobile)

## Troubleshooting

### Plugin not loading?
1. Check manifest.json ID: `obsidian-node-manager`
2. Ensure main.js was built: `npm run build`
3. Restart Obsidian completely
4. Check console for errors (Ctrl+Shift+I)

### Changes not showing?
1. In development, use `npm run dev`
2. Rebuild after changes
3. Restart Obsidian

## Next Steps

After building:
1. Copy entire folder to `.obsidian/plugins/`
2. Enable in Obsidian Settings
3. Open panel with ribbon icon
4. Start managing nodes!

## Support

For issues or feature requests:
- Check README.md for full documentation
- Review source code comments
- File issues on GitHub

