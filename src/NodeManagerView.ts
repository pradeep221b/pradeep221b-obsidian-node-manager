import { ItemView, WorkspaceLeaf, Notice } from 'obsidian';
import NodeManagerPlugin from './main';

export const NODE_MANAGER_VIEW_ID = 'node-manager-view';

type Tab = 'dashboard' | 'add' | 'remove' | 'history';

export class NodeManagerView extends ItemView {
  plugin: NodeManagerPlugin;
  private currentTab: Tab = 'dashboard';

  constructor(leaf: WorkspaceLeaf, plugin: NodeManagerPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return NODE_MANAGER_VIEW_ID;
  }

  getDisplayText(): string {
    return 'Node Manager';
  }

  getIcon(): string {
    return 'network';
  }

  async onOpen() {
    const container = this.containerEl.children[1];
    container.empty();

    const tabBar = container.createDiv('nm-tab-bar');
    const tabs: { id: Tab; label: string; icon: string }[] = [
      { id: 'dashboard', label: 'Dashboard', icon: '📊' },
      { id: 'add',       label: 'Add Node',  icon: '➕' },
      { id: 'remove',    label: 'Remove',    icon: '❌' },
      { id: 'history',   label: 'History',   icon: '⏮️' }
    ];

    tabs.forEach(tab => {
      const btn = tabBar.createEl('button', {
        text: `${tab.icon} ${tab.label}`,
        cls: 'nm-tab-btn'
      });

      if (tab.id === this.currentTab) {
        btn.addClass('nm-tab-active');
      }

      btn.addEventListener('click', () => this.switchTab(tab.id));
    });

    const content = container.createDiv('nm-content');
    await this.renderCurrentTab(content);
  }

  async switchTab(tab: Tab) {
    this.currentTab = tab;
    const container = this.containerEl.children[1];
    container.empty();
    await this.onOpen();
  }

  private async renderCurrentTab(container: HTMLElement) {
    switch (this.currentTab) {
      case 'dashboard': await this.renderDashboard(container); break;
      case 'add':       await this.renderAddNode(container);   break;
      case 'remove':    await this.renderRemoveNode(container); break;
      case 'history':   await this.renderHistory(container);   break;
    }
  }

  private ts(): string {
    return new Date().toISOString().replace('T', ' ').substring(0, 19);
  }

  private parseTerms(raw: string): string[] {
    return raw.split(',').map(t => t.trim()).filter(t => t.length > 0);
  }

  // ── Dashboard ────────────────────────────────────────────────────────────

  private async renderDashboard(container: HTMLElement) {
    const content = container.createDiv('nm-panel');

    // Header row: title + refresh button
    const header = content.createDiv('nm-dash-header');
    header.createEl('h2', { text: 'Vault Dashboard' });
    const refreshBtn = header.createEl('button', { text: '↻ Refresh', cls: 'nm-btn-refresh' });
    refreshBtn.addEventListener('click', async () => this.switchTab('dashboard'));

    const body = content.createDiv('nm-dash-body');
    body.createEl('p', { text: 'Scanning…', cls: 'nm-dash-scanning' });

    try {
      const stats    = await this.plugin.scanner.scanVault();
      const allNodes = await this.plugin.scanner.getAllNodes();

      body.empty();

      // ── Metric cards ───────────────────────────────────────────────────
      const metrics = body.createDiv('nm-metric-cards');

      const nodeCard = metrics.createDiv('nm-metric-card');
      nodeCard.createEl('div', { text: `${allNodes.length}`, cls: 'nm-metric-value' });
      nodeCard.createEl('div', { text: 'Nodes', cls: 'nm-metric-label' });

      const connCard = metrics.createDiv('nm-metric-card');
      connCard.createEl('div', { text: `${stats.totalConnections}`, cls: 'nm-metric-value' });
      connCard.createEl('div', { text: 'Connections', cls: 'nm-metric-label' });

      // ── Nodes section (search + top/bottom 25) ────────────────────────
      const allSorted = Object.entries(stats.nodeConnections)
        .sort((a, b) => b[1] - a[1]); // descending by connections

      const nodesSection = body.createDiv('nm-nodes-section');

      // Search bar
      const searchInput = nodesSection.createEl('input', {
        type: 'text',
        attr: { placeholder: '🔍  Search nodes…' },
        cls: 'nm-node-search'
      });

      // Label row: title + toggle
      const nodeHeader = nodesSection.createDiv('nm-nodes-header');
      const nodeLabel  = nodeHeader.createEl('span', { text: 'Top 25', cls: 'nm-section-label' });
      const toggleBtn  = nodeHeader.createEl('button', { text: 'Least 25', cls: 'nm-btn-toggle' });

      // Scrollable list
      const listEl = nodesSection.createDiv('nm-node-list');

      let showBottom  = false;
      let searchQuery = '';

      const renderList = () => {
        listEl.empty();

        let items: [string, number][];

        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          items = allSorted.filter(([node]) => node.toLowerCase().includes(q));
        } else if (showBottom) {
          items = allSorted.slice(-25).reverse(); // 25 least connected, ascending
        } else {
          items = allSorted.slice(0, 25);         // 25 most connected
        }

        if (items.length === 0) {
          listEl.createEl('p', { text: 'No nodes found', cls: 'nm-node-empty' });
          return;
        }

        items.forEach(([node, count], i) => {
          const item = listEl.createDiv('nm-top-item');
          let color = 'nm-red';
          if (count >= 10) color = 'nm-green';
          else if (count >= 3) color = 'nm-yellow';
          item.createEl('span', { text: `${i + 1}. ${node}` });
          item.createEl('span', { text: `${count}`, cls: `nm-count ${color}` });
        });
      };

      toggleBtn.addEventListener('click', () => {
        showBottom = !showBottom;
        searchInput.value = '';
        searchQuery = '';
        nodeLabel.textContent  = showBottom ? 'Least 25' : 'Top 25';
        toggleBtn.textContent  = showBottom ? 'Top 25' : 'Least 25';
        renderList();
      });

      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value.trim();
        nodeLabel.textContent = searchQuery ? 'Search Results' : (showBottom ? 'Least 25' : 'Top 25');
        renderList();
      });

      renderList();

    } catch (e) {
      body.empty();
      body.createEl('p', { text: `Error: ${e}` });
    }
  }

  // ── Add Node (supports comma-separated multi-add) ─────────────────────

  private async renderAddNode(container: HTMLElement) {
    const content = container.createDiv('nm-panel');
    content.createEl('h2', { text: 'Add Node' });
    content.createEl('p', { text: 'Enter a term to link across your vault. Use commas for multiple.' });

    const input = content.createEl('input', {
      type: 'text',
      attr: { placeholder: 'Python, JavaScript, NumPy' }
    });

    let notFoundEl: HTMLElement | null = null;
    let previewEl: HTMLElement | null = null;

    const runPreview = async () => {
      const terms = this.parseTerms(input.value);
      if (terms.length === 0) return;

      if (notFoundEl) { notFoundEl.remove(); notFoundEl = null; }
      if (previewEl) { previewEl.remove(); previewEl = null; }

      try {
        type TermPreview = { term: string; total: number; files: number; nodeExists: boolean };
        type TermGroup = { typedTerm: string; variants: TermPreview[] };
        const notFoundTerms: string[] = [];
        const groups: TermGroup[] = [];

        for (const term of terms) {
          const variants = await this.plugin.adder.findCaseVariants(term);
          if (variants.length === 0) {
            notFoundTerms.push(term);
          } else {
            const groupVariants: TermPreview[] = [];
            for (const variant of variants) {
              const p = await this.plugin.adder.previewAddition(variant);
              groupVariants.push({ term: variant, total: p.totalBrackets, files: p.files.length, nodeExists: p.nodeExists });
            }
            groups.push({ typedTerm: term, variants: groupVariants });
          }
        }

        if (notFoundTerms.length > 0) {
          notFoundEl = content.createDiv('nm-not-found');
          notFoundEl.createEl('span', { text: `Not found: ${notFoundTerms.map(t => `"${t}"`).join(', ')}` });
        }

        if (groups.length === 0) return;

        previewEl = content.createDiv('nm-preview');
        previewEl.createEl('h3', { text: 'Preview' });

        groups.forEach(group => {
          const groupEl = previewEl!.createDiv('nm-preview-group');

          const header = groupEl.createDiv('nm-preview-group-header');
          const toggle = header.createEl('span', { text: '▼', cls: 'nm-group-toggle' });
          header.createEl('span', { text: ` ${group.typedTerm}`, cls: 'nm-group-title' });
          if (group.variants.length > 1) {
            header.createEl('span', { text: ` (${group.variants.length})`, cls: 'nm-group-count' });
          }

          const itemsEl = groupEl.createDiv('nm-preview-group-items');

          header.addEventListener('click', () => {
            const collapsed = itemsEl.hasClass('nm-collapsed');
            if (collapsed) {
              itemsEl.removeClass('nm-collapsed');
              toggle.textContent = '▼';
            } else {
              itemsEl.addClass('nm-collapsed');
              toggle.textContent = '▶';
            }
          });

          group.variants.forEach(r => {
            const row = itemsEl.createDiv('nm-list-item');
            const suffix = r.nodeExists ? ' (node file exists)' : '';
            row.createEl('span', { text: `[[${r.term}]] → ${r.total} connections in ${r.files} files${suffix}` });

            const addBtn = row.createEl('button', { text: '[Add]' });
            addBtn.addEventListener('click', async () => {
              try {
                addBtn.disabled = true;
                addBtn.textContent = '...';
                const result = await this.plugin.adder.addNode(r.term);
                if (result.bracketsAdded > 0) {
                  await this.plugin.operationLog.log(
                    this.ts(), 'ADD', r.term, result.filesUpdated, result.bracketsAdded
                  );
                }
                new Notice(`Added [[${r.term}]]: ${result.bracketsAdded} connections in ${result.filesUpdated} files`);
                row.remove();
                if (itemsEl.childElementCount === 0) groupEl.remove();
                if (previewEl && previewEl.querySelectorAll('.nm-preview-group').length === 0) {
                  previewEl.remove(); previewEl = null;
                }
              } catch (e) {
                new Notice(`Error: ${e}`);
                addBtn.disabled = false;
                addBtn.textContent = '[Add]';
              }
            });
          });
        });

        const actions = previewEl.createDiv('nm-actions');
        const cancelBtn = actions.createEl('button', { text: '[Cancel]', cls: 'nm-btn-cancel' });
        cancelBtn.addEventListener('click', () => {
          if (previewEl) { previewEl.remove(); previewEl = null; }
          if (notFoundEl) { notFoundEl!.remove(); notFoundEl = null; }
        });

      } catch (e) {
        if (previewEl) previewEl.createEl('p', { text: `Error: ${e}` });
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runPreview();
    });
  }

  // ── Remove Node (supports comma-separated multi-remove) ───────────────

  private async renderRemoveNode(container: HTMLElement) {
    const content = container.createDiv('nm-panel');
    content.createEl('h2', { text: 'Remove Node' });
    content.createEl('p', { text: 'Enter a term to unlink from your vault. Use commas for multiple.' });

    const input = content.createEl('input', {
      type: 'text',
      attr: { placeholder: 'Python, JavaScript' }
    });

    let notFoundEl: HTMLElement | null = null;
    let previewEl: HTMLElement | null = null;

    const runPreview = async () => {
      const terms = this.parseTerms(input.value);
      if (terms.length === 0) return;

      if (notFoundEl) { notFoundEl.remove(); notFoundEl = null; }
      if (previewEl) { previewEl.remove(); previewEl = null; }

      try {
        type TermPreview = { term: string; total: number; files: number; nodeExists: boolean };
        type TermGroup = { typedTerm: string; variants: TermPreview[] };
        const notFoundTerms: string[] = [];
        const groups: TermGroup[] = [];

        for (const term of terms) {
          const variants = await this.plugin.remover.findBracketedVariants(term);
          if (variants.length === 0) {
            notFoundTerms.push(term);
          } else {
            const groupVariants: TermPreview[] = [];
            for (const variant of variants) {
              const p = await this.plugin.remover.previewRemoval(variant);
              groupVariants.push({ term: variant, total: p.totalBrackets, files: p.files.length, nodeExists: p.nodeExists });
            }
            groups.push({ typedTerm: term, variants: groupVariants });
          }
        }

        if (notFoundTerms.length > 0) {
          notFoundEl = content.createDiv('nm-not-found');
          notFoundEl.createEl('span', { text: `Not found: ${notFoundTerms.map(t => `"${t}"`).join(', ')}` });
        }

        if (groups.length === 0) return;

        previewEl = content.createDiv('nm-preview');
        previewEl.createEl('h3', { text: 'Preview' });

        let totalRemaining = groups.reduce((s, g) => s + g.variants.length, 0);

        groups.forEach(group => {
          const groupEl = previewEl!.createDiv('nm-preview-group');
          let groupRemaining = group.variants.length;

          const header = groupEl.createDiv('nm-preview-group-header');
          const toggle = header.createEl('span', { text: '▼', cls: 'nm-group-toggle' });
          header.createEl('span', { text: ` ${group.typedTerm}`, cls: 'nm-group-title' });
          if (group.variants.length > 1) {
            header.createEl('span', { text: ` (${group.variants.length})`, cls: 'nm-group-count' });
          }

          const itemsEl = groupEl.createDiv('nm-preview-group-items');

          header.addEventListener('click', () => {
            const collapsed = itemsEl.hasClass('nm-collapsed');
            if (collapsed) {
              itemsEl.removeClass('nm-collapsed');
              toggle.textContent = '▼';
            } else {
              itemsEl.addClass('nm-collapsed');
              toggle.textContent = '▶';
            }
          });

          group.variants.forEach(r => {
            const row = itemsEl.createDiv('nm-list-item');
            const nodeNote = r.nodeExists ? ' · node file will be removed' : '';
            const fileLabel = r.files === 1 ? 'file' : 'files';
            const linkLabel = r.total === 1 ? 'link' : 'links';
            row.createEl('span', { text: `[[${r.term}]] — ${r.total} ${linkLabel} across ${r.files} ${fileLabel}${nodeNote}` });

            const removeBtn = row.createEl('button', { text: '[Remove]' });
            removeBtn.addEventListener('click', async () => {
              try {
                removeBtn.disabled = true;
                removeBtn.textContent = '...';
                const result = await this.plugin.remover.removeNode(r.term);
                if (result.bracketsRemoved > 0 || result.nodeDeleted) {
                  await this.plugin.operationLog.log(
                    this.ts(), 'REMOVE', r.term, result.filesUpdated, result.bracketsRemoved
                  );
                }
                new Notice(`Removed [[${r.term}]]: ${result.bracketsRemoved} brackets from ${result.filesUpdated} files`);
                row.remove();
                groupRemaining--;
                totalRemaining--;
                if (groupRemaining === 0) groupEl.remove();
                if (totalRemaining === 0) { previewEl!.remove(); previewEl = null; }
              } catch (e) {
                new Notice(`Error: ${e}`);
                removeBtn.disabled = false;
                removeBtn.textContent = '[Remove]';
              }
            });
          });
        });

        const actions = previewEl.createDiv('nm-actions');
        const cancelBtn = actions.createEl('button', { text: '[Cancel]', cls: 'nm-btn-cancel' });
        cancelBtn.addEventListener('click', () => {
          if (previewEl) { previewEl.remove(); previewEl = null; }
          if (notFoundEl) { notFoundEl!.remove(); notFoundEl = null; }
        });

      } catch (e) {
        if (previewEl) previewEl.createEl('p', { text: `Error: ${e}` });
      }
    };

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runPreview();
    });
  }

  // ── History ───────────────────────────────────────────────────────────

  private async renderHistory(container: HTMLElement) {
    const content = container.createDiv('nm-panel');
    content.createEl('h2', { text: 'Operation History' });

    try {
      const ops = await this.plugin.operationLog.getRecentOperations(50);

      if (ops.length === 0) {
        content.createEl('p', { text: 'No operations logged yet' });
        return;
      }

      // Group by date (first 10 chars of timestamp: YYYY-MM-DD)
      const byDate = new Map<string, typeof ops>();
      ops.forEach(op => {
        const date = op.timestamp.trim().substring(0, 10);
        if (!byDate.has(date)) byDate.set(date, []);
        byDate.get(date)!.push(op);
      });

      byDate.forEach((dateOps, date) => {
        const groupEl = content.createDiv('nm-preview-group');

        const header = groupEl.createDiv('nm-preview-group-header');
        const toggle = header.createEl('span', { text: '▼', cls: 'nm-group-toggle' });
        header.createEl('span', { text: ` ${date}`, cls: 'nm-group-title' });
        header.createEl('span', { text: ` (${dateOps.length})`, cls: 'nm-group-count' });

        const itemsEl = groupEl.createDiv('nm-preview-group-items');

        header.addEventListener('click', () => {
          const collapsed = itemsEl.hasClass('nm-collapsed');
          if (collapsed) {
            itemsEl.removeClass('nm-collapsed');
            toggle.textContent = '▼';
          } else {
            itemsEl.addClass('nm-collapsed');
            toggle.textContent = '▶';
          }
        });

        dateOps.forEach(op => {
          const time = op.timestamp.trim().substring(11, 19);
          const item = itemsEl.createDiv('nm-history-item');
          item.setAttribute('data-term', op.term.toLowerCase());
          item.createEl('span', { text: `${time} — ${op.type} [[${op.term}]]` });

          if (op.type === 'UNDO') return; // no undo button for undo entries

          const btn = item.createEl('button', { text: '[Undo]' });
          btn.addEventListener('click', async () => {
            try {
              btn.disabled = true;
              btn.textContent = '...';

              if (op.type === 'ADD') {
                await this.plugin.remover.removeNode(op.term);
              } else if (op.type === 'REMOVE') {
                await this.plugin.adder.addNode(op.term);
              }

              await this.plugin.operationLog.log(
                this.ts(), 'UNDO', op.term, 0, 0,
                `Undid ${op.type} of [[${op.term}]]`
              );

              new Notice(`Undone: ${op.type} [[${op.term}]]`);
              item.remove();
              if (itemsEl.childElementCount === 0) groupEl.remove();

              // Remove all other visible rows for the same term to prevent conflicting undos
              const termLower = op.term.toLowerCase();
              content.querySelectorAll(`.nm-history-item[data-term="${termLower}"]`).forEach(el => el.remove());
              // Clean up any accordion groups that are now empty
              content.querySelectorAll('.nm-preview-group').forEach(g => {
                const inner = g.querySelector('.nm-preview-group-items');
                if (inner && inner.childElementCount === 0) g.remove();
              });
            } catch (e) {
              new Notice(`Undo failed: ${e}`);
              btn.disabled = false;
              btn.textContent = '[Undo]';
            }
          });
        });
      });
    } catch (e) {
      content.createEl('p', { text: `Error: ${e}` });
    }
  }

}
